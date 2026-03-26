"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [inputText, setInputText] = useState("");
  const [operation, setOperation] = useState("uppercase");
  const router = useRouter();

  const fetchTasks = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    try {
      const res = await fetch("http://localhost:5000/api/tasks", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      } else {
        localStorage.removeItem("token");
        router.push("/login");
      }
    } catch {
      console.error("Failed to fetch tasks");
    }
  };

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 3000); // Poll status every 3 sec
    return () => clearInterval(interval);
  }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    try {
      const res = await fetch("http://localhost:5000/api/tasks", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title, input_text: inputText, operation }),
      });
      if (res.ok) {
        setTitle("");
        setInputText("");
        fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">AI Task Platform Dashboard</h1>
          <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded shadow transition-all">Logout</button>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
          <h2 className="text-xl font-semibold mb-4">Create New Task</h2>
          <form onSubmit={handleCreateTask} className="flex gap-4 items-end flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="w-full border px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Input Text</label>
              <input type="text" value={inputText} onChange={e => setInputText(e.target.value)} required className="w-full border px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex-1 min-w-[150px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Operation</label>
              <select value={operation} onChange={e => setOperation(e.target.value)} className="w-full border px-3 py-2 rounded-lg bg-white">
                <option value="uppercase">Uppercase</option>
                <option value="lowercase">Lowercase</option>
                <option value="reverse string">Reverse String</option>
                <option value="word count">Word Count</option>
              </select>
            </div>
            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2 rounded-lg shadow-md transition-all h-[42px]">
              Run AI Task
            </button>
          </form>
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold -mb-2">Your Tasks</h2>
          {tasks.length === 0 ? <p className="text-gray-500">No tasks found.</p> : null}
          {tasks.map(task => (
            <div key={task._id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 transition-all hover:shadow-md">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{task.title} <span className="text-sm font-normal text-gray-500 ml-2">({task.operation})</span></h3>
                  <p className="text-sm text-gray-600 mt-1"><span className="font-medium">Input:</span> {task.input_text}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  task.status === 'success' ? 'bg-green-100 text-green-800' : 
                  task.status === 'failed' ? 'bg-red-100 text-red-800' : 
                  task.status === 'running' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {task.status.toUpperCase()}
                </span>
              </div>
              
              {(task.status === 'success' || task.status === 'failed') && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-sm font-medium text-gray-700 mb-1">Result:</p>
                  <pre className="text-sm whitespace-pre-wrap text-gray-800">{JSON.stringify(task.result, null, 2)}</pre>
                  
                  <div className="mt-3">
                    <p className="text-xs font-medium text-gray-500 mb-1">Logs:</p>
                    <div className="bg-gray-900 text-gray-300 p-3 rounded-md text-xs font-mono max-h-32 overflow-y-auto">
                      {task.logs.map((log: string, idx: number) => (
                        <div key={idx} className="pb-1">{'>'} {log}</div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
