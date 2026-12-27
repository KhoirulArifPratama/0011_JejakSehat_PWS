(function () {
  "use strict";

  var STORAGE_KEYS = {
    access: "jejaksehat_access_token",
    refresh: "jejaksehat_refresh_token",
    user: "jejaksehat_user",
    session: "jejaksehat_chat_session",
    messages: "jejaksehat_chat_messages"
  };

  var els = {
    messages: document.getElementById("messages"),
    suggestions: document.getElementById("suggestions"),
    form: document.getElementById("chatForm"),
    input: document.getElementById("messageInput"),
    sendBtn: document.getElementById("sendBtn"),
    authStatus: document.getElementById("authStatus"),
    loginBtn: document.getElementById("loginBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    clearBtn: document.getElementById("clearBtn"),
    modal: document.getElementById("loginModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    authTitle: document.getElementById("authTitle"),
    authDesc: document.getElementById("authDesc"),
    loginForm: document.getElementById("loginForm"),
    loginEmail: document.getElementById("loginEmail"),
    loginPassword: document.getElementById("loginPassword"),
    loginError: document.getElementById("loginError"),
    loginSubmit: document.getElementById("loginSubmit"),
    registerForm: document.getElementById("registerForm"),
    registerName: document.getElementById("registerName"),
    registerEmail: document.getElementById("registerEmail"),
    registerPassword: document.getElementById("registerPassword"),
    registerError: document.getElementById("registerError"),
    registerSubmit: document.getElementById("registerSubmit"),
    switchText: document.getElementById("switchText"),
    switchAuthBtn: document.getElementById("switchAuthBtn"),
    loginHint: document.getElementById("loginHint")
  };

  var state = {
    messages: [],
    sending: false,
    authMode: "login"
  };

  /* ---------- Penyimpanan lokal ---------- */
  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* penyimpanan penuh / diblokir: abaikan */
    }
  }

  function getAccessToken() {
    return localStorage.getItem(STORAGE_KEYS.access) || "";
  }

  function getRefreshToken() {
    return localStorage.getItem(STORAGE_KEYS.refresh) || "";
  }

  function getUser() {
    return readJson(STORAGE_KEYS.user, null);
  }

  function saveAuth(data) {
    localStorage.setItem(STORAGE_KEYS.access, data.access_token);
    if (data.refresh_token) {
      localStorage.setItem(STORAGE_KEYS.refresh, data.refresh_token);
    }
    if (data.user) {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
    }
  }

  function clearAuth() {
    localStorage.removeItem(STORAGE_KEYS.access);
    localStorage.removeItem(STORAGE_KEYS.refresh);
    localStorage.removeItem(STORAGE_KEYS.user);
  }

  function getSessionId() {
    var existing = localStorage.getItem(STORAGE_KEYS.session);
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing;

    var random = "";
    if (window.crypto && window.crypto.getRandomValues) {
      var bytes = new Uint8Array(8);
      window.crypto.getRandomValues(bytes);
      random = Array.prototype.map
        .call(bytes, function (b) { return ("0" + b.toString(16)).slice(-2); })
        .join("");
    } else {
      random = Math.random().toString(16).slice(2) + Date.now().toString(16);
    }

    var id = "sesi-" + random;
    localStorage.setItem(STORAGE_KEYS.session, id);
    return id;
  }

  /* ---------- Markdown-lite yang aman (escape dulu) ---------- */
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderMarkdown(text) {
    var inline = function (line) {
      var safe = escapeHtml(line);
      safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      return safe.replace(/`([^`]+)`/g, "<code>$1</code>");
    };

    var html = [];
    var paragraph = [];
    var list = [];

    function flushParagraph() {
      if (paragraph.length) {
        html.push("<p>" + paragraph.join("<br>") + "</p>");
        paragraph = [];
      }
    }

    function flushList() {
      if (list.length) {
        html.push("<ul>" + list.map(function (item) { return "<li>" + item + "</li>"; }).join("") + "</ul>");
        list = [];
      }
    }

    String(text || "").replace(/\r\n/g, "\n").split("\n").forEach(function (line) {
      var trimmed = line.trim();

      if (/^[•\-*]\s+/.test(trimmed)) {
        flushParagraph();
        list.push(inline(trimmed.replace(/^[•\-*]\s+/, "")));
      } else if (!trimmed) {
        flushParagraph();
        flushList();
      } else {
        flushList();
        paragraph.push(inline(trimmed));
      }
    });

    flushParagraph();
    flushList();
    return html.join("");
  }

  /* ---------- Render pesan ---------- */
  function scrollToBottom() {
    els.messages.scrollTop = els.messages.scrollHeight;
  }

  function renderWelcome() {
    var welcome = document.createElement("div");
    welcome.className = "welcome";
    welcome.innerHTML =
      "<h2>Ada yang bisa dibantu?</h2>" +
      "<p>Tanyakan seputar keluhan ringan, faskes terdekat, atau cara memakai API JejakSehat. Setelah masuk sebagai pasien, saya bisa merangkum data kesehatan keluarga Anda.</p>";
    welcome.appendChild(els.suggestions);
    els.suggestions.classList.add("suggestions--welcome");
    els.messages.appendChild(welcome);
  }

  function appendMessage(role, text, meta) {
    var welcome = els.messages.querySelector(".welcome");
    if (welcome) {
      if (els.suggestions.classList.contains("suggestions--welcome")) {
        els.suggestions.classList.remove("suggestions--welcome");
        els.form.parentNode.insertBefore(els.suggestions, els.form);
      }
      welcome.remove();
    }

    var isUser = role === "user";
    var row = document.createElement("div");
    row.className = "msg msg--" + (isUser ? "user" : "assistant");

    var bubble = document.createElement("div");
    bubble.className = "msg__bubble";
    bubble.innerHTML = isUser
      ? "<p>" + escapeHtml(text).replace(/\n/g, "<br>") + "</p>"
      : renderMarkdown(text);

    row.appendChild(bubble);
    els.messages.appendChild(row);
    scrollToBottom();
    return row;
  }

  function showTyping() {
    var row = document.createElement("div");
    row.className = "msg msg--assistant typing";
    row.id = "typingIndicator";

    var bubble = document.createElement("div");
    bubble.className = "msg__bubble";
    bubble.setAttribute("aria-label", "Sedang menulis jawaban");
    bubble.innerHTML =
      '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';

    row.appendChild(bubble);
    els.messages.appendChild(row);
    scrollToBottom();
    return row;
  }

  function removeTyping() {
    var typing = document.getElementById("typingIndicator");
    if (typing) typing.remove();
  }

  function persistMessages() {
    writeJson(STORAGE_KEYS.messages, state.messages.slice(-100));
    syncClearButton();
  }

  function syncClearButton() {
    els.clearBtn.classList.toggle("hidden", state.messages.length === 0);
  }

  function restoreMessages() {
    var stored = readJson(STORAGE_KEYS.messages, []);
    if (!Array.isArray(stored) || !stored.length) {
      renderWelcome();
      syncClearButton();
      return;
    }

    state.messages = stored.filter(function (m) {
      return m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string";
    });

    if (!state.messages.length) {
      renderWelcome();
      syncClearButton();
      return;
    }

    state.messages.forEach(function (m) {
      appendMessage(m.role, m.text, m.meta);
    });
    syncClearButton();
  }

  /* ---------- Saran pertanyaan ---------- */
  function renderSuggestions(items) {
    els.suggestions.innerHTML = "";
    (items || []).slice(0, 6).forEach(function (text) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = text;
      chip.addEventListener("click", function () {
        if (state.sending) return;
        sendMessage(text);
      });
      els.suggestions.appendChild(chip);
    });
    scrollToBottom();
  }

  async function loadSuggestions() {
    try {
      var headers = {};
      var token = getAccessToken();
      if (token) headers.Authorization = "Bearer " + token;

      var response = await fetch("/api/chat/suggestions", { headers: headers });
      if (!response.ok) throw new Error("gagal");
      var data = await response.json();
      renderSuggestions(data.suggestions);
    } catch (error) {
      renderSuggestions([
        "Apa itu JejakSehat?",
        "Tips meredakan demam",
        "Cara menambah anggota keluarga",
        "Cari faskes di Bandung"
      ]);
    }
  }

  /* ---------- Autentikasi ---------- */
  function updateAuthUi() {
    var user = getUser();
    var loggedIn = Boolean(user && getAccessToken());

    els.loginBtn.classList.toggle("hidden", loggedIn);
    els.logoutBtn.classList.toggle("hidden", !loggedIn);

    if (loggedIn) {
      var label = user.role === "ADMIN" ? "Admin" : "Pasien";
      els.authStatus.textContent = user.nama + " · " + label;
    } else {
      els.authStatus.textContent = "Mode tamu";
    }
    els.authStatus.classList.toggle("is-authed", loggedIn);
  }

  async function apiRequest(url, options) {
    options = options || {};
    var headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    var token = getAccessToken();
    if (token) headers.Authorization = "Bearer " + token;

    var response = await fetch(url, Object.assign({}, options, { headers: headers }));

    if (response.status === 401 && getRefreshToken() && !options._retried) {
      try {
        var refreshRes = await fetch("/api/auth/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: getRefreshToken() })
        });

        if (refreshRes.ok) {
          var refreshed = await refreshRes.json();
          localStorage.setItem(STORAGE_KEYS.access, refreshed.access_token);
          return apiRequest(url, Object.assign({}, options, { _retried: true }));
        }
      } catch (error) {
        /* biarkan gagal di bawah */
      }
      clearAuth();
      updateAuthUi();
    }

    return response;
  }

  async function verifySession() {
    if (!getAccessToken()) {
      updateAuthUi();
      return;
    }

    try {
      var response = await apiRequest("/api/auth/me");
      if (response.ok) {
        var user = await response.json();
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      } else {
        clearAuth();
      }
    } catch (error) {
      /* offline: tetap pakai data lokal */
    }
    updateAuthUi();
  }

  function setAuthMode(mode) {
    var isRegister = mode === "register";
    state.authMode = isRegister ? "register" : "login";

    els.loginForm.classList.toggle("hidden", isRegister);
    els.registerForm.classList.toggle("hidden", !isRegister);
    els.loginError.classList.add("hidden");
    els.registerError.classList.add("hidden");

    els.authTitle.textContent = isRegister ? "Daftar akun pasien" : "Masuk sebagai pasien";
    els.authDesc.innerHTML = isRegister
      ? "Buat akun <strong>PASIEN</strong> baru agar chatbot bisa merangkum data kesehatan Anda."
      : "Gunakan akun <strong>PASIEN</strong> agar chatbot bisa merangkum data kesehatan Anda.";
    els.switchText.textContent = isRegister ? "Sudah punya akun?" : "Belum punya akun?";
    els.switchAuthBtn.textContent = isRegister ? "Masuk" : "Daftar";
    els.loginHint.classList.toggle("hidden", isRegister);

    els.loginForm.reset();
    els.registerForm.reset();
  }

  function openModal() {
    setAuthMode("login");
    els.modal.classList.remove("hidden");
    setTimeout(function () { els.loginEmail.focus(); }, 30);
  }

  function closeModal() {
    els.modal.classList.add("hidden");
  }

  function focusAuthField() {
    if (state.authMode === "register") {
      els.registerName.focus();
    } else {
      els.loginEmail.focus();
    }
  }

  function showFormError(el, message) {
    el.textContent = message;
    el.classList.remove("hidden");
  }

  async function handleLogin(event) {
    event.preventDefault();
    els.loginError.classList.add("hidden");
    els.loginSubmit.disabled = true;
    els.loginSubmit.textContent = "Memproses...";

    try {
      var response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: els.loginEmail.value.trim(),
          password: els.loginPassword.value
        })
      });

      var data = await response.json().catch(function () { return {}; });

      if (!response.ok) {
        els.loginError.textContent = data.message || "Login gagal. Periksa email dan password.";
        els.loginError.classList.remove("hidden");
        return;
      }

      saveAuth(data);
      updateAuthUi();
      closeModal();
      await loadSuggestions();

      if (data.user && data.user.role === "ADMIN") {
        addAssistantMessage(
          "Anda masuk sebagai **ADMIN**. Akun admin dapat mengelola faskes dan mencari faskes, tetapi tidak dapat membaca data medis pasien. Coba tanyakan \"Cari faskes di Bandung\".",
          "Sesi admin"
        );
      } else {
        addAssistantMessage(
          "Berhasil masuk sebagai **" + (data.user ? data.user.nama : "Pasien") + "**. Sekarang Anda bisa bertanya \"Ringkasan data saya\", \"Riwayat alergi saya\", atau \"Kunjungan terakhir saya\".",
          "Sesi pasien"
        );
      }
    } catch (error) {
      els.loginError.textContent = "Tidak dapat terhubung ke server. Coba lagi.";
      els.loginError.classList.remove("hidden");
    } finally {
      els.loginSubmit.disabled = false;
      els.loginSubmit.textContent = "Masuk";
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    els.registerError.classList.add("hidden");

    var nama = els.registerName.value.trim();
    var email = els.registerEmail.value.trim();
    var password = els.registerPassword.value;

    if (nama.length < 3) {
      showFormError(els.registerError, "Nama minimal 3 karakter.");
      els.registerName.focus();
      return;
    }
    if (!email) {
      showFormError(els.registerError, "Email wajib diisi.");
      els.registerEmail.focus();
      return;
    }
    if (password.length < 8) {
      showFormError(els.registerError, "Password minimal 8 karakter.");
      els.registerPassword.focus();
      return;
    }

    els.registerSubmit.disabled = true;
    els.registerSubmit.textContent = "Mendaftar...";

    try {
      var response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: nama, email: email, password: password })
      });
      var data = await response.json().catch(function () { return {}; });

      if (!response.ok) {
        showFormError(els.registerError, data.message || "Pendaftaran gagal. Coba lagi.");
        return;
      }

      // Akun dibuat (201) → langsung login agar pengguna tidak mengetik ulang.
      var loginRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, password: password })
      });
      var loginData = await loginRes.json().catch(function () { return {}; });

      if (!loginRes.ok) {
        setAuthMode("login");
        els.loginEmail.value = email;
        showFormError(els.loginError, "Akun berhasil dibuat. Silakan masuk.");
        els.loginEmail.focus();
        return;
      }

      saveAuth(loginData);
      updateAuthUi();
      closeModal();
      await loadSuggestions();
      addAssistantMessage(
        "Akun berhasil dibuat. Selamat datang, **" + (loginData.user ? loginData.user.nama : nama) + "**! Sekarang Anda bisa bertanya \"Ringkasan data saya\", \"Riwayat alergi saya\", atau \"Kunjungan terakhir saya\".",
        "Sesi pasien"
      );
    } catch (error) {
      showFormError(els.registerError, "Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      els.registerSubmit.disabled = false;
      els.registerSubmit.textContent = "Daftar";
    }
  }

  function addAssistantMessage(text, meta) {
    state.messages.push({ role: "assistant", text: text, meta: meta || "" });
    appendMessage("assistant", text, meta);
    persistMessages();
  }

  async function handleLogout() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } catch (error) {
      /* tetap logout di sisi klien */
    }
    clearAuth();
    updateAuthUi();
    await loadSuggestions();
    addAssistantMessage("Anda sudah keluar. Sekarang saya menjawab dalam mode tamu.", "Mode tamu");
  }

  async function handleClear() {
    state.messages = [];
    persistMessages();
    els.messages.innerHTML = "";
    renderWelcome();

    var token = getAccessToken();
    if (token) {
      try {
        await apiRequest("/api/chat/history?session_id=" + encodeURIComponent(getSessionId()), {
          method: "DELETE"
        });
      } catch (error) {
        /* riwayat server bersifat opsional */
      }
    }
    await loadSuggestions();
  }

  /* ---------- Kirim pesan ---------- */
  function setSending(value) {
    state.sending = value;
    els.sendBtn.disabled = value;
    els.input.disabled = value;
  }

  async function sendMessage(rawText) {
    var text = String(rawText || "").trim();
    if (!text || state.sending) return;
    if (text.length > 500) text = text.slice(0, 500);

    appendMessage("user", text);
    state.messages.push({ role: "user", text: text });
    persistMessages();

    els.input.value = "";
    autoResize();
    setSending(true);
    showTyping();

    try {
      var response = await apiRequest("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          session_id: getSessionId()
        })
      });

      var data = await response.json().catch(function () { return {}; });
      removeTyping();

      if (!response.ok) {
        addAssistantMessage(
          data.message || "Maaf, terjadi kendala saat menghubungi server. Silakan coba lagi.",
          "Gagal"
        );
        return;
      }

      var label = data.source === "llm" ? "Sumber: LLM" : "Sumber: basis aturan";
      addAssistantMessage(data.reply, label);

      if (Array.isArray(data.suggestions) && data.suggestions.length) {
        renderSuggestions(data.suggestions);
      }
    } catch (error) {
      removeTyping();
      addAssistantMessage(
        "Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.",
        "Offline"
      );
    } finally {
      setSending(false);
      els.input.focus();
    }
  }

  function autoResize() {
    els.input.style.height = "auto";
    els.input.style.height = Math.min(els.input.scrollHeight, 120) + "px";
  }

  /* ---------- Event listener ---------- */
  els.form.addEventListener("submit", function (event) {
    event.preventDefault();
    sendMessage(els.input.value);
  });

  els.input.addEventListener("input", autoResize);
  els.input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(els.input.value);
    }
  });

  els.loginBtn.addEventListener("click", openModal);
  els.closeModalBtn.addEventListener("click", closeModal);
  els.modal.addEventListener("click", function (event) {
    if (event.target === els.modal) closeModal();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeModal();
  });
  els.loginForm.addEventListener("submit", handleLogin);
  els.registerForm.addEventListener("submit", handleRegister);
  els.switchAuthBtn.addEventListener("click", function () {
    setAuthMode(state.authMode === "register" ? "login" : "register");
    focusAuthField();
  });
  els.logoutBtn.addEventListener("click", handleLogout);
  els.clearBtn.addEventListener("click", handleClear);

  /* ---------- Inisialisasi ---------- */
  getSessionId();
  restoreMessages();
  updateAuthUi();
  loadSuggestions();
  verifySession().then(loadSuggestions);
  els.input.focus();
})();
