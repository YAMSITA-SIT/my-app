const taskInput = document.getElementById("taskInput");
const deadlineInput = document.getElementById("deadlineInput");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");

function formatDeadline(deadline) {
  if (!deadline) return "締切なし";
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return "締切なし";
  return date.toLocaleString("ja-JP");
}

function isOverdue(task) {
  if (!task.deadline) return false;
  if (task.status === "done") return false;
  return new Date(task.deadline) < new Date();
}

function getStatusLabel(status) {
  if (status === "done") return "完了";
  if (status === "hold") return "保留";
  return "未着手";
}

async function loadTasks() {
  try {
    const res = await fetch("/api/tasks");
    if (!res.ok) throw new Error("取得失敗");

    const tasks = await res.json();
    taskList.innerHTML = "";

    if (tasks.length === 0) {
      taskList.innerHTML = '<li class="empty-message">まだタスクがありません</li>';
      return;
    }

    tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item";

      if (task.status === "done") {
        li.classList.add("done");
      } else if (task.status === "hold") {
        li.classList.add("hold");
      } else {
        li.classList.add("todo");
      }

      if (isOverdue(task)) {
        li.classList.add("overdue");
      }

      const info = document.createElement("div");
      info.className = "task-info";

      const title = document.createElement("div");
      title.className = "task-title";
      title.textContent = task.title;

      const meta = document.createElement("div");
      meta.className = "task-meta";
      meta.textContent = `状態: ${getStatusLabel(task.status)} / 締切: ${formatDeadline(task.deadline)}`;

      info.appendChild(title);
      info.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const doneBtn = document.createElement("button");
      doneBtn.textContent = "完了";
      doneBtn.className = "done-btn";
      doneBtn.addEventListener("click", async () => {
        await updateStatus(task.id, "done");
      });

      const holdBtn = document.createElement("button");
      holdBtn.textContent = "保留";
      holdBtn.className = "hold-btn";
      holdBtn.addEventListener("click", async () => {
        await updateStatus(task.id, "hold");
      });

      const todoBtn = document.createElement("button");
      todoBtn.textContent = "未着手";
      todoBtn.className = "todo-btn";
      todoBtn.addEventListener("click", async () => {
        await updateStatus(task.id, "todo");
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.textContent = "削除";
      deleteBtn.className = "delete-btn";
      deleteBtn.addEventListener("click", async () => {
        await deleteTask(task.id);
      });

      actions.appendChild(doneBtn);
      actions.appendChild(holdBtn);
      actions.appendChild(todoBtn);
      actions.appendChild(deleteBtn);

      li.appendChild(info);
      li.appendChild(actions);
      taskList.appendChild(li);
    });
  } catch (error) {
    console.error("読み込みエラー:", error);
    taskList.innerHTML = '<li class="empty-message">読み込みに失敗しました</li>';
  }
}

async function addTask() {
  const text = taskInput.value.trim();
  const deadline = deadlineInput.value;

  if (text === "") {
    alert("タスク名を入力してください");
    return;
  }

  try {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: text,
        deadline: deadline || null
      })
    });

    if (!res.ok) {
      throw new Error("追加失敗");
    }

    taskInput.value = "";
    deadlineInput.value = "";
    await loadTasks();
  } catch (error) {
    console.error("追加エラー:", error);
    alert("追加できませんでした");
  }
}

async function deleteTask(id) {
  try {
    const res = await fetch(`/api/tasks/${id}`, {
      method: "DELETE"
    });

    if (!res.ok) {
      throw new Error("削除失敗");
    }

    await loadTasks();
  } catch (error) {
    console.error("削除エラー:", error);
    alert("削除できませんでした");
  }
}

async function updateStatus(id, status) {
  try {
    const res = await fetch(`/api/tasks/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status })
    });

    if (!res.ok) {
      throw new Error("状態更新失敗");
    }

    await loadTasks();
  } catch (error) {
    console.error("状態更新エラー:", error);
    alert("状態を更新できませんでした");
  }
}

addBtn.addEventListener("click", addTask);

taskInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    addTask();
  }
});

loadTasks();