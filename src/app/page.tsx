"use client";

import { useEffect, useState, FormEvent } from "react";
import { supabase, Todo } from "@/lib/supabase";

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null
  );

  useEffect(() => {
    fetchTodos();
  }, []);

  async function fetchTodos() {
    setLoading(true);
    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setErrorMessage("タスクの読み込みに失敗しました。");
    } else {
      setTodos(data ?? []);
      setErrorMessage(null);
    }
    setLoading(false);
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;

    setSubmitting(true);
    const { data, error } = await supabase
      .from("todos")
      .insert({ title })
      .select()
      .single();

    if (error) {
      setErrorMessage("タスクの追加に失敗しました。もう一度お試しください。");
    } else if (data) {
      setTodos((prev) => [data, ...prev]);
      setNewTitle("");
      setErrorMessage(null);
    }
    setSubmitting(false);
  }

  async function toggleTodo(todo: Todo) {
    const nextState = !todo.is_completed;
    setTodos((prev) =>
      prev.map((t) => (t.id === todo.id ? { ...t, is_completed: nextState } : t))
    );

    const { error } = await supabase
      .from("todos")
      .update({ is_completed: nextState })
      .eq("id", todo.id);

    if (error) {
      setTodos((prev) =>
        prev.map((t) =>
          t.id === todo.id ? { ...t, is_completed: todo.is_completed } : t
        )
      );
      setErrorMessage("更新に失敗しました。もう一度お試しください。");
    }
  }

  async function deleteTodo(id: string) {
    const previous = todos;
    setTodos((prev) => prev.filter((t) => t.id !== id));
    setConfirmingDeleteId(null);

    const { error } = await supabase.from("todos").delete().eq("id", id);
    if (error) {
      setTodos(previous);
      setErrorMessage("削除に失敗しました。もう一度お試しください。");
    }
  }

  const remainingCount = todos.filter((t) => !t.is_completed).length;

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-4 py-10 dark:bg-black">
      <main className="w-full max-w-lg">
        <h1 className="mb-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          ToDo リスト
        </h1>
        <p className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
          {loading ? "読み込み中..." : `残り ${remainingCount} 件`}
        </p>

        <form onSubmit={handleAdd} className="mb-4 flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="新しいタスクを入力"
            aria-label="新しいタスク"
            className="flex-1 rounded-lg border border-zinc-300 px-4 py-3 text-base focus:border-zinc-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
          <button
            type="submit"
            disabled={submitting || !newTitle.trim()}
            className="rounded-lg bg-zinc-900 px-5 py-3 text-base font-medium text-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900"
          >
            追加
          </button>
        </form>

        {errorMessage && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {errorMessage}
          </div>
        )}

        {loading ? (
          <p className="text-center text-zinc-400">読み込み中...</p>
        ) : todos.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-300 py-12 text-center text-zinc-400 dark:border-zinc-700">
            タスクがまだありません。
            <br />
            上の入力欄から追加してみましょう。
          </div>
        ) : (
          <ul className="space-y-2">
            {todos.map((todo) => (
              <li
                key={todo.id}
                className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <button
                  type="button"
                  onClick={() => toggleTodo(todo)}
                  aria-label={todo.is_completed ? "未完了に戻す" : "完了にする"}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-lg ${
                    todo.is_completed
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-zinc-300 dark:border-zinc-600"
                  }`}
                >
                  {todo.is_completed && "✓"}
                </button>

                <span
                  className={`flex-1 break-words text-base ${
                    todo.is_completed
                      ? "text-zinc-400 line-through"
                      : "text-zinc-900 dark:text-zinc-50"
                  }`}
                >
                  {todo.title}
                </span>

                {confirmingDeleteId === todo.id ? (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => deleteTodo(todo.id)}
                      className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white"
                    >
                      削除する
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDeleteId(null)}
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600"
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingDeleteId(todo.id)}
                    aria-label="削除"
                    className="shrink-0 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800"
                  >
                    削除
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
