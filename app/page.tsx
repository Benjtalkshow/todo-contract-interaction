"use client"

import { useState, useEffect } from "react"
import { createWalletClient, custom } from "viem"
import { sepolia } from "viem/chains"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Wallet, Plus, Check, Edit, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { CONTRACT_ABI, CONTRACT_ADDRESS, type Task } from "@/lib/contract"

declare global {
  interface Window {
    ethereum?: any
  }
}

export default function BlockchainTodoApp() {
  const [account, setAccount] = useState<string>("")
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTaskDescription, setNewTaskDescription] = useState("")
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [editDescription, setEditDescription] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [nextTaskId, setNextTaskId] = useState(0)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

  useEffect(() => {
    const checkWalletConnection = async () => {
      if (typeof window.ethereum !== "undefined") {
        try {
          const accounts = await window.ethereum.request({ method: "eth_accounts" })
          if (accounts.length > 0) {
            setAccount(accounts[0])
          }
        } catch (error) {
          console.error("Failed to check wallet connection", error)
        }
      }
    }

    checkWalletConnection()

    if (typeof window.ethereum !== "undefined") {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length > 0) {
          setAccount(accounts[0])
        } else {
          setAccount("")
        }
      }

      window.ethereum.on("accountsChanged", handleAccountsChanged)

      return () => {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged)
      }
    }
  }, [])

  const connectWallet = async () => {
    if (typeof window.ethereum !== "undefined") {
      try {
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" })
        setAccount(accounts[0])
        toast.success("Wallet Connected", {
          description: `Connected to ${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`,
        })
      } catch (error) {
        toast.error("Connection Failed", {
          description: "Failed to connect wallet",
        })
        console.error("Failed to connect wallet", error)
      }
    } else {
      toast("No Wallet Found", {
        description: "Please install MetaMask or another Web3 wallet",
      })
    }
  }

  const getWalletClient = () => {
    if (typeof window.ethereum !== "undefined") {
      return createWalletClient({
        chain: sepolia,
        transport: custom(window.ethereum),
      })
    }
    return null
  }

  const createTask = async () => {
    if (!account || !newTaskDescription.trim()) return

    const walletClient = getWalletClient()
    if (!walletClient) return

    setIsLoading(true)
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "createTask",
        args: [newTaskDescription],
        account: account as `0x${string}`,
      })

      toast.success("Task Created", {
        description: "Your task has been created on the blockchain",
      })

      const newTask: Task = {
        id: nextTaskId,
        description: newTaskDescription,
        completed: false,
      }
      setTasks((prev) => [...prev, newTask])
      setNextTaskId((prev) => prev + 1)
      setNewTaskDescription("")
      setIsCreateDialogOpen(false)
    } catch (error) {
      toast.error("Transaction Failed", {
        description: "Failed to create task",
      })
      console.error("Failed to create task", error)
    } finally {
      setIsLoading(false)
    }
  }

  const completeTask = async (taskId: number) => {
    if (!account) return

    const walletClient = getWalletClient()
    if (!walletClient) return

    setIsLoading(true)
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "completeTask",
        args: [BigInt(taskId)],
        account: account as `0x${string}`,
      })

      toast.success("Task Completed", {
        description: "Task marked as completed on the blockchain",
      })

      setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, completed: true } : task)))
    } catch (error) {
      toast.error("Transaction Failed", {
        description: "Failed to complete task",
      })
      console.error("Failed to complete task", error)
    } finally {
      setIsLoading(false)
    }
  }

  const updateTask = async () => {
    if (!account || !editingTask || !editDescription.trim()) return

    const walletClient = getWalletClient()
    if (!walletClient) return

    setIsLoading(true)
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "updateTask",
        args: [BigInt(editingTask.id), editDescription],
        account: account as `0x${string}`,
      })

      toast.success("Task Updated", {
        description: "Task has been updated on the blockchain",
      })

      setTasks((prev) =>
        prev.map((task) => (task.id === editingTask.id ? { ...task, description: editDescription } : task)),
      )
      setEditingTask(null)
      setEditDescription("")
      setIsEditDialogOpen(false)
    } catch (error) {
      toast.error("Transaction Failed", {
        description: "Failed to update task",
      })
      console.error("Failed to update task", error)
    } finally {
      setIsLoading(false)
    }
  }

  const startEditTask = (task: Task) => {
    setEditingTask(task)
    setEditDescription(task.description)
    setIsEditDialogOpen(true)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Check className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">BlockTodo</h1>
          </div>

          {account ? (
            <div className="flex items-center space-x-4">
              <Badge variant="secondary" className="px-3 py-1">
                {account.slice(0, 6)}...{account.slice(-4)}
              </Badge>
              <Button onClick={connectWallet} variant="outline" size="sm">
                <Wallet className="w-4 h-4 mr-2" />
                Switch Wallet
              </Button>
            </div>
          ) : (
            <Button onClick={connectWallet} className="bg-primary text-primary-foreground">
              <Wallet className="w-4 h-4 mr-2" />
              Connect Wallet
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {!account ? (
          <Card className="max-w-md mx-auto text-center">
            <CardHeader>
              <CardTitle>Welcome to BlockTodo</CardTitle>
              <CardDescription>Connect your wallet to start managing tasks on the blockchain</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={connectWallet} className="w-full">
                <Wallet className="w-4 h-4 mr-2" />
                Connect Wallet
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="max-w-4xl mx-auto">
            {/* Create Task Section */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold text-foreground">My Tasks</h2>
                <p className="text-muted-foreground mt-1">Manage your tasks on the blockchain</p>
              </div>

              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-accent text-accent-foreground">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Task
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Task</DialogTitle>
                    <DialogDescription>
                      Add a new task to the blockchain. This will require a transaction.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="task-description">Task Description</Label>
                      <Textarea
                        id="task-description"
                        placeholder="Enter your task description..."
                        value={newTaskDescription}
                        onChange={(e) => setNewTaskDescription(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        onClick={createTask}
                        disabled={isLoading || !newTaskDescription.trim()}
                        className="flex-1"
                      >
                        {isLoading && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                        Create Task
                      </Button>
                      <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Tasks Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {tasks.map((task) => (
                <Card key={task.id} className={`transition-all ${task.completed ? "opacity-75" : ""}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2">
                        <Badge variant={task.completed ? "default" : "secondary"}>#{task.id}</Badge>
                        {task.completed && (
                          <Badge variant="default" className="bg-green-500">
                            <Check className="w-3 h-3 mr-1" />
                            Done
                          </Badge>
                        )}
                      </div>
                      <div className="flex space-x-1">
                        <Button variant="ghost" size="sm" onClick={() => startEditTask(task)} disabled={task.completed}>
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p
                      className={`text-sm ${task.completed ? "line-through text-muted-foreground" : "text-card-foreground"}`}
                    >
                      {task.description}
                    </p>
                    {!task.completed && (
                      <Button
                        onClick={() => completeTask(task.id)}
                        disabled={isLoading}
                        className="w-full mt-4 bg-accent text-accent-foreground"
                        size="sm"
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Mark Complete
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {tasks.length === 0 && (
              <Card className="text-center py-12">
                <CardContent>
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Plus className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No tasks yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Create your first task to get started with blockchain task management
                  </p>
                  <Button onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Task
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Edit Task Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Edit Task</DialogTitle>
                  <DialogDescription>Update your task description. This will require a transaction.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="edit-description">Task Description</Label>
                    <Textarea
                      id="edit-description"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={updateTask} disabled={isLoading || !editDescription.trim()} className="flex-1">
                      {isLoading && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                      Update Task
                    </Button>
                    <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </main>
    </div>
  )
}
