(() => {
  const jsonFetch = async (url, options = {}) => {
    const resp = await fetch(url, {
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
    let data = null;
    try {
      data = await resp.json();
    } catch {
      data = null;
    }
    if (!resp.ok) {
      const err =
        (data && (data.error || data.message)) ||
        `Request failed with status ${resp.status}`;
      throw new Error(err);
    }
    return data;
  };

  window.APP_ON_LOGIN = () => {
    const form = document.getElementById("login-form");
    const submitBtn = document.getElementById("login-submit");
    const msgEl = document.getElementById("login-message");
    if (!form || !submitBtn || !msgEl) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;

      msgEl.textContent = "";
      submitBtn.disabled = true;

      try {
        await jsonFetch("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        msgEl.textContent = "Login successful, redirecting...";
        setTimeout(() => {
          window.location.href = "/dashboard";
        }, 500);
      } catch (err) {
        msgEl.textContent = err.message;
      } finally {
        submitBtn.disabled = false;
      }
    });
  };

  window.APP_ON_REGISTER = () => {
    const form = document.getElementById("register-form");
    const submitBtn = document.getElementById("register-submit");
    const msgEl = document.getElementById("register-message");
    if (!form || !submitBtn || !msgEl) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("reg-email").value.trim();
      const password = document.getElementById("reg-password").value;

      msgEl.textContent = "";
      submitBtn.disabled = true;

      try {
        await jsonFetch("/auth/register", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        msgEl.textContent = "Account created, redirecting to login...";
        setTimeout(() => {
          window.location.href = "/login";
        }, 700);
      } catch (err) {
        msgEl.textContent = err.message;
      } finally {
        submitBtn.disabled = false;
      }
    });
  };

  window.APP_ON_DASHBOARD = () => {
    const logoutBtn = document.getElementById("logout-btn");
    const form = document.getElementById("scan-form");
    const submitBtn = document.getElementById("scan-submit");
    const msgEl = document.getElementById("scan-message");
    const resultEl = document.getElementById("scan-result");
    const historyContainer = document.getElementById("history-container");

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          await jsonFetch("/auth/logout", { method: "POST" });
        } catch {
        } finally {
          window.location.href = "/login";
        }
      });
    }

    const renderHistory = (items) => {
      if (!items || !items.length) {
        historyContainer.innerHTML =
          '<p class="helper-text">No scans yet. Upload a leaf image to begin.</p>';
        return;
      }

      const ul = document.createElement("ul");
      ul.className = "history-list";

      items.forEach((item) => {
        const li = document.createElement("li");
        li.className = "history-item";

        const left = document.createElement("div");
        const title = document.createElement("div");
        title.textContent = item.prediction;
        const meta = document.createElement("div");
        meta.className = "history-meta";
        const when = new Date(item.created_at);
        meta.textContent = when.toLocaleString();
        left.appendChild(title);
        left.appendChild(meta);

        const conf = document.createElement("div");
        conf.textContent = `${(item.confidence * 100).toFixed(1)}%`;

        const actions = document.createElement("div");
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-secondary";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", async () => {
          if (!confirm("Delete this scan from history?")) return;
          delBtn.disabled = true;
          try {
            await jsonFetch(`/scans/history/${item.id}`, { method: "DELETE" });
            await loadHistory();
          } catch (err) {
            alert(err.message);
          } finally {
            delBtn.disabled = false;
          }
        });
        actions.appendChild(delBtn);

        li.appendChild(left);
        li.appendChild(conf);
        li.appendChild(actions);
        ul.appendChild(li);
      });

      historyContainer.innerHTML = "";
      historyContainer.appendChild(ul);
    };

    const loadHistory = async () => {
      try {
        const items = await jsonFetch("/scans/history", { method: "GET" });
        renderHistory(items);
      } catch (err) {
        historyContainer.innerHTML = `<p>Error loading history: ${err.message}</p>`;
      }
    };

    if (form && submitBtn && msgEl && resultEl && historyContainer) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fileInput = document.getElementById("scan-image");
        const file = fileInput && fileInput.files && fileInput.files[0];
        if (!file) {
          msgEl.textContent = "Please choose an image file.";
          return;
        }
        msgEl.textContent = "Running scan...";
        submitBtn.disabled = true;

        try {
          const formData = new FormData();
          formData.append("image", file);
          const resp = await fetch("/scans/scan", {
            method: "POST",
            body: formData,
            credentials: "same-origin",
          });
          if (!resp.ok) {
            let data = null;
            try {
              data = await resp.json();
            } catch {
              data = null;
            }
            const msg =
              (data && (data.error || data.message)) ||
              `Request failed with status ${resp.status}`;
            throw new Error(msg);
          }
          const data = await resp.json();
          msgEl.textContent = "Scan complete.";
          resultEl.textContent = `${data.prediction} (${(
            data.confidence * 100
          ).toFixed(1)}%)`;
          await loadHistory();
        } catch (err) {
          msgEl.textContent = err.message;
        } finally {
          submitBtn.disabled = false;
        }
      });

      loadHistory();
    }
  };
})();

