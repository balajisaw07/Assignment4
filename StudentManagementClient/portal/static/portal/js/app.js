(() => {
  "use strict";

  const body = document.body;
  const apiBase = body.dataset.apiBase.replace(/\/+$/, "");
  const recordId = body.dataset.recordId;
  const page = body.dataset.page;
  const toast = document.getElementById("toast");
  let toastTimer;

  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === page || (page.includes("department") && link.dataset.nav === "departments") || (page.includes("student") && link.dataset.nav === "students")) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  function notify(message, isError = false) {
    toast.textContent = message;
    toast.classList.toggle("error", isError);
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3800);
  }

  async function api(path, options = {}) {
    let response;
    try {
      response = await fetch(`${apiBase}${path}`, {
        ...options,
        headers: {
          Accept: "application/json",
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });
    } catch {
      throw new Error("Could not reach the API. Check that the backend is running and try again.");
    }
    const text = await response.text();
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error(`The API returned an unexpected response (${response.status}).`);
      }
    }
    if (!response.ok) {
      const error = new Error(errorMessage(payload) || `The request failed (${response.status}).`);
      error.payload = payload;
      throw error;
    }
    return payload;
  }

  function errorMessage(payload) {
    if (!payload) return "";
    if (typeof payload.detail === "string") return payload.detail;
    return Object.entries(payload).map(([field, messages]) => {
      const readable = Array.isArray(messages) ? messages.join(" ") : String(messages);
      return `${field === "non_field_errors" ? "" : `${field.replaceAll("_", " ")}: `}${readable}`;
    }).join(" · ");
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function badge(status) {
    const node = element("span", `status-badge status-${String(status).toLowerCase()}`, status);
    return node;
  }

  function initials(value) {
    return value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "—";
  }

  function addActionCell(row, links) {
    const cell = row.insertCell();
    const actions = element("div", "row-actions");
    links.forEach(({ label, href, onClick }) => {
      if (onClick) {
        const button = element("button", "", label);
        button.type = "button";
        button.addEventListener("click", onClick);
        actions.append(button);
      } else {
        const anchor = element("a", "", label);
        anchor.href = href;
        actions.append(anchor);
      }
    });
    cell.append(actions);
  }

  async function loadDashboard() {
    const metrics = document.getElementById("dashboard-metrics");
    const overview = document.getElementById("department-overview");
    try {
      const data = await api("/dashboard/summary/");
      const values = [data.total_departments, data.total_students, data.active_students, data.inactive_students];
      metrics.querySelectorAll(".metric-value").forEach((node, index) => {
        node.classList.remove("skeleton");
        node.textContent = Number(values[index] ?? 0).toLocaleString();
      });
      overview.replaceChildren();
      const departments = data.department_counts || [];
      if (!departments.length) {
        overview.append(element("p", "loading-line", "No departments yet. Add one to get started."));
        return;
      }
      const maximum = Math.max(...departments.map((item) => item.student_count), 1);
      departments.forEach((department) => {
        const row = element("a", "overview-item");
        row.href = `/departments/${department.id}/`;
        const name = element("span");
        name.append(element("span", "overview-name", department.name), element("small", "overview-code", department.code));
        const track = element("span", "progress-track");
        const fill = element("span", "progress-fill");
        fill.style.width = `${Math.max((department.student_count / maximum) * 100, 4)}%`;
        track.append(fill);
        row.append(name, track, element("span", "overview-count", String(department.student_count)));
        overview.append(row);
      });
    } catch (error) {
      metrics.querySelectorAll(".metric-value").forEach((node) => {
        node.classList.remove("skeleton");
        node.textContent = "—";
      });
      overview.replaceChildren(element("p", "loading-line", error.message));
    }
  }

  async function loadDepartments() {
    const query = document.getElementById("department-search").value.trim();
    const params = new URLSearchParams();
    if (query) params.set("search", query);
    const tbody = document.getElementById("department-rows");
    const empty = document.getElementById("department-empty");
    try {
      const items = await api(`/departments/${params.size ? `?${params}` : ""}`);
      tbody.replaceChildren();
      document.getElementById("department-total").textContent = `${items.length} ${items.length === 1 ? "department" : "departments"}`;
      empty.hidden = items.length !== 0;
      items.forEach((item) => {
        const row = tbody.insertRow();
        const department = row.insertCell();
        const label = element("div", "department-cell");
        label.append(element("span", "dept-avatar", initials(item.department_code)), element("span"));
        label.lastChild.append(element("strong", "", item.department_name), element("small", "", item.department_code));
        department.append(label);
        row.insertCell().textContent = item.hod_name;
        const contact = row.insertCell();
        contact.append(element("span", "", item.email), element("small", "department-code", item.contact_number));
        row.insertCell().textContent = item.student_count ?? 0;
        row.insertCell().append(badge(item.is_active ? "Active" : "Inactive"));
        addActionCell(row, [
          { label: "View", href: `/departments/${item.id}/` },
          { label: "Edit", href: `/departments/${item.id}/edit/` },
          { label: "Delete", onClick: () => deleteRecord("departments", item.id, `Delete ${item.department_name}?`, loadDepartments) },
        ]);
      });
    } catch (error) {
      tbody.replaceChildren();
      empty.hidden = false;
      empty.querySelector("strong").textContent = "Unable to load departments";
      empty.querySelector("p").textContent = error.message;
      document.getElementById("department-total").textContent = "";
    }
  }

  async function populateDepartmentFilter() {
    const select = document.getElementById("department-filter");
    if (!select) return;
    try {
      const departments = await api("/departments/");
      departments.forEach((department) => {
        const option = element("option", "", department.department_name);
        option.value = department.id;
        select.append(option);
      });
    } catch (error) {
      notify(error.message, true);
    }
  }

  async function loadStudents() {
    const params = new URLSearchParams();
    const search = document.getElementById("student-search").value.trim();
    const department = document.getElementById("department-filter").value;
    const status = document.getElementById("status-filter").value;
    if (search) params.set("search", search);
    if (department) params.set("department", department);
    if (status) params.set("status", status);
    const tbody = document.getElementById("student-rows");
    const empty = document.getElementById("student-empty");
    try {
      const items = await api(`/students/${params.size ? `?${params}` : ""}`);
      tbody.replaceChildren();
      document.getElementById("student-total").textContent = `${items.length} ${items.length === 1 ? "student" : "students"}`;
      empty.hidden = items.length !== 0;
      items.forEach((item) => {
        const row = tbody.insertRow();
        const student = row.insertCell();
        const fullName = `${item.first_name} ${item.last_name}`;
        const label = element("div", "student-name");
        label.append(element("span", "student-avatar", initials(fullName)), element("span"));
        label.lastChild.append(element("strong", "", fullName), element("small", "", item.email));
        student.append(label);
        row.insertCell().textContent = item.roll_number;
        row.insertCell().textContent = item.department_name;
        row.insertCell().textContent = item.course_name;
        row.insertCell().textContent = item.phone_number;
        row.insertCell().textContent = `${item.percentage}%`;
        row.insertCell().textContent = item.admission_date;
        row.insertCell().append(badge(item.student_status));
        addActionCell(row, [
          { label: "View", href: `/students/${item.id}/` },
          { label: "Edit", href: `/students/${item.id}/edit/` },
          { label: "Delete", onClick: () => deleteRecord("students", item.id, `Delete student ${fullName}?`, loadStudents) },
        ]);
      });
    } catch (error) {
      tbody.replaceChildren();
      empty.hidden = false;
      empty.querySelector("strong").textContent = "Unable to load students";
      empty.querySelector("p").textContent = error.message;
      document.getElementById("student-total").textContent = "";
    }
  }

  async function deleteRecord(resource, id, question, onSuccess) {
    if (!window.confirm(question)) return;
    try {
      await api(`/${resource}/${id}/`, { method: "DELETE" });
      notify("Record deleted successfully.");
      onSuccess();
    } catch (error) {
      notify(error.message, true);
    }
  }

  function applyRecordToForm(form, record) {
    Object.entries(record).forEach(([name, value]) => {
      const field = form.elements.namedItem(name);
      if (!field) return;
      if (field.type === "checkbox") field.checked = Boolean(value);
      else field.value = value ?? "";
    });
  }

  function clearErrors(form) {
    form.querySelectorAll(".field-error").forEach((node) => { node.textContent = ""; });
    form.querySelectorAll(".invalid").forEach((node) => node.classList.remove("invalid"));
  }

  function displayErrors(form, payload) {
    clearErrors(form);
    Object.entries(payload || {}).forEach(([name, messages]) => {
      const field = form.elements.namedItem(name);
      const error = form.querySelector(`[data-error="${CSS.escape(name)}"]`);
      const message = Array.isArray(messages) ? messages.join(" ") : String(messages);
      if (field) field.classList.add("invalid");
      if (error) error.textContent = message;
      else notify(message, true);
    });
  }

  async function loadDepartmentOptions(form, selectedId, existingDepartment) {
    const select = form.elements.namedItem("department");
    const hint = document.getElementById("department-hint");
    try {
      const departments = await api("/departments/?is_active=true");
      select.replaceChildren(new Option("Select a department", ""));
      departments.forEach((department) => select.add(new Option(department.department_name, department.id)));
      if (existingDepartment && !departments.some((department) => String(department.id) === String(selectedId))) {
        select.add(new Option(`${existingDepartment.department_name} (inactive · current)`, existingDepartment.id));
        if (hint) hint.textContent = "This student’s current department is inactive. Keep the existing department or transfer to an active one.";
      }
      if (selectedId) select.value = String(selectedId);
      if (!departments.length && !existingDepartment) {
        select.replaceChildren(new Option("No active departments available", ""));
        if (hint) hint.textContent = "Create or activate a department before registering a student.";
      }
    } catch (error) {
      select.replaceChildren(new Option("Could not load departments", ""));
      if (hint) hint.textContent = error.message;
    }
  }

  async function setupForm(kind) {
    const form = document.getElementById(`${kind}-form`);
    const isEdit = Boolean(recordId);
    let existing;
    try {
      if (kind === "student") await loadDepartmentOptions(form, null);
      if (isEdit) {
        existing = await api(`/${kind === "student" ? "students" : "departments"}/${recordId}/`);
        if (kind === "student") await loadDepartmentOptions(form, existing.department, { department_name: existing.department_name, id: existing.department });
        applyRecordToForm(form, existing);
        document.getElementById("form-title").textContent = `Edit ${kind}`;
        form.querySelector('button[type="submit"]').innerHTML = `<span>✓</span> Save changes`;
      }
    } catch (error) {
      notify(error.message, true);
      form.querySelectorAll("input,select,textarea,button").forEach((field) => { field.disabled = true; });
      return;
    }

    form.addEventListener("input", (event) => {
      const field = event.target;
      const error = form.querySelector(`[data-error="${CSS.escape(field.name)}"]`);
      if (error) error.textContent = "";
      field.classList.remove("invalid");
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearErrors(form);
      if (!form.reportValidity()) return;
      const data = {};
      new FormData(form).forEach((value, name) => { data[name] = value; });
      form.querySelectorAll('input[type="checkbox"]').forEach((field) => { data[field.name] = field.checked; });
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        await api(`/${kind === "student" ? "students" : "departments"}/${isEdit ? `${recordId}/` : ""}`, {
          method: isEdit ? "PUT" : "POST",
          body: JSON.stringify(data),
        });
        notify(`${kind === "student" ? "Student" : "Department"} ${isEdit ? "updated" : "created"} successfully.`);
        window.setTimeout(() => { window.location.href = kind === "student" ? "/students/" : "/departments/"; }, 500);
      } catch (error) {
        displayErrors(form, error.payload);
        notify(error.message, true);
      } finally {
        submit.disabled = false;
      }
    });
  }

  async function loadDetail() {
    const type = body.dataset.recordType;
    const resource = type === "student" ? "students" : "departments";
    const content = document.getElementById("detail-content");
    try {
      const data = await api(`/${resource}/${recordId}/`);
      const title = type === "student" ? `${data.first_name} ${data.last_name}` : data.department_name;
      document.getElementById("detail-title").textContent = title;
      document.getElementById("detail-subtitle").textContent = type === "student" ? `${data.roll_number} · ${data.department_name}` : `${data.department_code} · Department details`;
      const edit = document.getElementById("detail-edit");
      edit.href = `/${resource}/${recordId}/edit/`;
      const fields = type === "student"
        ? [["Roll number", data.roll_number], ["Email", data.email], ["Phone", data.phone_number], ["Date of birth", data.date_of_birth], ["Gender", data.gender], ["Department", data.department_name], ["Course", data.course_name], ["Admission date", data.admission_date], ["Percentage", `${data.percentage}%`], ["Status", data.student_status], ["Address", data.address, true]]
        : [["Department code", data.department_code], ["Head of department", data.hod_name], ["Email", data.email], ["Contact number", data.contact_number], ["Established", data.established_date], ["Enrolled students", String(data.student_count ?? 0)], ["Status", data.is_active ? "Active" : "Inactive"], ["Description", data.description || "—", true]];
      content.replaceChildren();
      fields.forEach(([label, value, wide]) => {
        const item = element("div", `detail-item${wide ? " detail-item-wide" : ""}`);
        item.append(element("span", "", label), element("strong", "", String(value)));
        content.append(item);
      });
      document.getElementById("detail-delete").addEventListener("click", () => deleteRecord(resource, recordId, `Delete ${title}?`, () => {
        window.location.href = type === "student" ? "/students/" : "/departments/";
      }), { once: true });
    } catch (error) {
      content.replaceChildren(element("p", "loading-line", error.message));
      document.getElementById("detail-title").textContent = "Record unavailable";
      document.getElementById("detail-delete").disabled = true;
      document.getElementById("detail-edit").hidden = true;
    }
  }

  function debounce(callback, delay = 250) {
    let timer;
    return (...args) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => callback(...args), delay);
    };
  }

  if (page === "dashboard") loadDashboard();
  if (page === "departments") {
    document.getElementById("department-search").addEventListener("input", debounce(loadDepartments));
    loadDepartments();
  }
  if (page === "students") {
    document.getElementById("student-search").addEventListener("input", debounce(loadStudents));
    document.getElementById("department-filter").addEventListener("change", loadStudents);
    document.getElementById("status-filter").addEventListener("change", loadStudents);
    populateDepartmentFilter().then(loadStudents);
  }
  if (page === "department-form") setupForm("department");
  if (page === "student-form") setupForm("student");
  if (page === "department-detail" || page === "student-detail") loadDetail();
})();
