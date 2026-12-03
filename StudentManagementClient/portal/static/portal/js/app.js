"use strict";

const page = document.body.dataset.page;
const apiBase = document.body.dataset.apiBase.replace(/\/+$/, "");
const recordId = document.body.dataset.recordId;
const recordType = document.body.dataset.recordType;
const toast = document.querySelector("#toast");

class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { detail: text };
    }
  }
  if (!response.ok) {
    throw new ApiError(messageFromPayload(payload, response.status), response.status, payload);
  }
  return payload;
}

function messageFromPayload(payload, status) {
  if (payload && typeof payload === "object") {
    if (typeof payload.detail === "string") return payload.detail;
    const messages = Object.values(payload).flatMap((value) =>
      Array.isArray(value) ? value : [value],
    );
    const first = messages.find((value) => typeof value === "string");
    if (first) return first;
  }
  return `The request failed (${status}). Please try again.`;
}

function notify(message, isError = false) {
  toast.textContent = message;
  toast.classList.toggle("error", isError);
  toast.classList.add("show");
  window.clearTimeout(notify.timeout);
  notify.timeout = window.setTimeout(() => toast.classList.remove("show"), 3600);
}

function showNoticeFromUrl() {
  const message = new URLSearchParams(window.location.search).get("notice");
  if (message) notify(message);
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function link(href, text) {
  const element = node("a", "", text);
  element.href = href;
  return element;
}

function statusBadge(value, active) {
  const badge = node(
    "span",
    `status-badge status-${(value || (active ? "Active" : "Inactive")).toLowerCase()}`,
    value || (active ? "Active" : "Inactive"),
  );
  return badge;
}

function renderEmptyRow(tbody, columns, message, isError = false) {
  tbody.replaceChildren();
  const row = node("tr");
  const cell = node("td");
  cell.colSpan = columns;
  const state = node("div", isError ? "empty-state error-state" : "empty-state");
  state.append(node("strong", "", message));
  if (isError) state.append(node("p", "", "Check the API connection and try again."));
  cell.append(state);
  row.append(cell);
  tbody.append(row);
}

function setTableLoading(tbody, columns, message) {
  tbody.replaceChildren();
  const row = node("tr");
  const cell = node("td");
  cell.colSpan = columns;
  cell.append(node("div", "loading-line", message));
  row.append(cell);
  tbody.append(row);
}

function departmentActions(department) {
  const actions = node("div", "row-actions");
  actions.append(link(`/departments/${department.id}/`, "View"));
  actions.append(link(`/departments/${department.id}/edit/`, "Edit"));
  const remove = node("button", "", "Delete");
  remove.type = "button";
  remove.dataset.deleteType = "department";
  remove.dataset.id = department.id;
  actions.append(remove);
  return actions;
}

function renderDepartments(departments) {
  const tbody = document.querySelector("#department-rows");
  const resultCount = document.querySelector("#department-result-count");
  resultCount.textContent = `${departments.length} department${departments.length === 1 ? "" : "s"}`;
  if (!departments.length) {
    renderEmptyRow(tbody, 6, "No departments found.");
    return;
  }
  tbody.replaceChildren();
  for (const department of departments) {
    const row = node("tr");
    const identity = node("td");
    const group = node("div", "department-cell");
    group.append(node("span", "dept-avatar", String(department.department_code || "").slice(0, 2)));
    const label = node("span");
    label.append(node("strong", "", department.department_name));
    label.append(node("small", "", department.department_code));
    group.append(label);
    identity.append(group);
    row.append(identity);
    row.append(node("td", "", department.hod_name));
    const contact = node("td");
    contact.append(document.createTextNode(department.email || ""));
    contact.append(document.createElement("br"));
    contact.append(node("small", "department-code", department.contact_number || ""));
    row.append(contact);
    row.append(node("td", "", String(department.student_count ?? 0)));
    const status = node("td");
    status.append(statusBadge(null, department.is_active));
    row.append(status);
    const actionCell = node("td");
    actionCell.append(departmentActions(department));
    row.append(actionCell);
    tbody.append(row);
  }
}

async function loadDepartments() {
  const tbody = document.querySelector("#department-rows");
  setTableLoading(tbody, 6, "Loading departments…");
  const params = new URLSearchParams();
  const search = document.querySelector("#department-search").value.trim();
  const active = document.querySelector("#department-status").value;
  if (search) params.set("search", search);
  if (active) params.set("is_active", active);
  try {
    const result = await apiRequest(`/departments/${params.size ? `?${params}` : ""}`);
    renderDepartments(result);
  } catch (error) {
    renderEmptyRow(tbody, 6, error.message, true);
    notify(error.message, true);
  }
}

function studentActions(student) {
  const actions = node("div", "row-actions");
  actions.append(link(`/students/${student.id}/`, "View"));
  actions.append(link(`/students/${student.id}/edit/`, "Edit"));
  const remove = node("button", "", "Delete");
  remove.type = "button";
  remove.dataset.deleteType = "student";
  remove.dataset.id = student.id;
  actions.append(remove);
  return actions;
}

function renderStudents(students) {
  const tbody = document.querySelector("#student-rows");
  document.querySelector("#student-result-count").textContent =
    `${students.length} student${students.length === 1 ? "" : "s"}`;
  if (!students.length) {
    renderEmptyRow(tbody, 9, "No students found.");
    return;
  }
  tbody.replaceChildren();
  for (const student of students) {
    const row = node("tr");
    const identity = node("td");
    const group = node("div", "student-name");
    group.append(node("span", "student-avatar", `${student.first_name[0] || ""}${student.last_name[0] || ""}`));
    const label = node("span");
    label.append(node("strong", "", `${student.first_name} ${student.last_name}`));
    label.append(node("small", "", student.email));
    group.append(label);
    identity.append(group);
    row.append(identity);
    row.append(node("td", "", student.roll_number));
    row.append(node("td", "", student.department_name));
    row.append(node("td", "", student.course_name));
    row.append(node("td", "", student.phone_number));
    row.append(node("td", "", `${student.percentage}%`));
    row.append(node("td", "", student.admission_date));
    const status = node("td");
    status.append(statusBadge(student.student_status));
    row.append(status);
    const actionCell = node("td");
    actionCell.append(studentActions(student));
    row.append(actionCell);
    tbody.append(row);
  }
}

async function loadStudentFilters() {
  const select = document.querySelector("#department-filter");
  const departments = await apiRequest("/departments/");
  for (const department of departments) {
    const option = node("option", "", department.department_name);
    option.value = department.id;
    select.append(option);
  }
}

async function loadStudents() {
  const tbody = document.querySelector("#student-rows");
  setTableLoading(tbody, 9, "Loading students…");
  const params = new URLSearchParams();
  const search = document.querySelector("#student-search").value.trim();
  const department = document.querySelector("#department-filter").value;
  const status = document.querySelector("#status-filter").value;
  if (search) params.set("search", search);
  if (department) params.set("department", department);
  if (status) params.set("status", status);
  try {
    const result = await apiRequest(`/students/${params.size ? `?${params}` : ""}`);
    renderStudents(result);
  } catch (error) {
    renderEmptyRow(tbody, 9, error.message, true);
    notify(error.message, true);
  }
}

async function loadDashboard() {
  const overview = document.querySelector("#department-overview");
  try {
    const summary = await apiRequest("/dashboard/summary/");
    for (const [key, value] of Object.entries(summary)) {
      const metric = document.querySelector(`[data-metric="${key}"]`);
      if (metric) {
        metric.textContent = String(value);
        metric.classList.remove("skeleton");
      }
    }
    overview.replaceChildren();
    if (!summary.department_counts.length) {
      const empty = node("p", "loading-line", "No departments yet. ");
      empty.append(link("/departments/new/", "Add a department"));
      overview.append(empty);
      return;
    }
    for (const department of summary.department_counts) {
      const item = node("a", "overview-item");
      item.href = `/departments/${department.id}/`;
      const identity = node("span");
      identity.append(node("span", "overview-name", department.name));
      identity.append(node("small", "overview-code", department.code));
      item.append(identity);
      const track = node("span", "progress-track");
      const fill = node("span", "progress-fill");
      const proportion = summary.total_students
        ? (department.student_count / summary.total_students) * 100
        : 0;
      fill.style.width = `${Math.min(proportion, 100)}%`;
      track.append(fill);
      item.append(track);
      item.append(node("span", "overview-count", String(department.student_count)));
      overview.append(item);
    }
  } catch (error) {
    overview.replaceChildren(node("p", "loading-line", `Dashboard data unavailable: ${error.message}`));
    notify(error.message, true);
  }
}

function clearFormErrors(form) {
  form.querySelectorAll("[data-error-for]").forEach((element) => {
    element.textContent = "";
  });
  const global = form.querySelector("#form-error");
  if (global) {
    global.textContent = "";
    global.hidden = true;
  }
}

function displayFormErrors(form, payload, message) {
  let hasFieldError = false;
  if (payload && typeof payload === "object") {
    for (const [field, values] of Object.entries(payload)) {
      const target = form.querySelector(`[data-error-for="${CSS.escape(field)}"]`);
      if (target) {
        target.textContent = Array.isArray(values) ? values.join(" ") : String(values);
        hasFieldError = true;
      }
    }
  }
  const global = form.querySelector("#form-error");
  if (global) {
    global.textContent = hasFieldError ? "Please correct the highlighted fields." : message;
    global.hidden = false;
  }
}

function formValues(form) {
  const values = {};
  for (const field of form.elements) {
    if (!field.name || field.name === "method" || field.disabled) continue;
    if (field.type === "checkbox") {
      values[field.name] = field.checked;
    } else {
      values[field.name] = field.value;
    }
  }
  return values;
}

function populateForm(form, record) {
  for (const [key, value] of Object.entries(record)) {
    const field = form.elements.namedItem(key);
    if (!field || field.name === "method") continue;
    if (field.type === "checkbox") field.checked = Boolean(value);
    else field.value = value ?? "";
  }
}

async function loadDepartmentForm(form) {
  if (!form.dataset.recordId) return;
  const record = await apiRequest(`/departments/${form.dataset.recordId}/`);
  populateForm(form, record);
}

async function loadStudentForm(form) {
  const select = form.elements.department;
  const [departments, student] = await Promise.all([
    apiRequest("/departments/?is_active=true"),
    form.dataset.recordId ? apiRequest(`/students/${form.dataset.recordId}/`) : Promise.resolve(null),
  ]);
  select.replaceChildren(new Option("Select a department", ""));
  for (const department of departments) {
    const option = new Option(department.department_name, department.id);
    select.add(option);
  }
  const hint = document.querySelector("#department-hint");
  if (!departments.length) hint.textContent = "No active departments available. Activate or create a department before admitting students.";
  if (student) {
    populateForm(form, student);
    if (!departments.some((department) => String(department.id) === String(student.department))) {
      select.add(new Option(`${student.department_name} (inactive · current)`, student.department));
      select.value = String(student.department);
      hint.textContent = "The current department is inactive. It may remain unchanged; choose an active department to transfer.";
    }
    document.querySelector("#save-partial").hidden = false;
  }
}

function redirectWithNotice(url, message) {
  window.location.assign(`${url}?notice=${encodeURIComponent(message)}`);
}

function bindForm(form, endpoint, defaultMethod, successMessage, successUrl) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    const submitter = event.submitter;
    const method = submitter?.value === "PATCH" ? "PATCH" : defaultMethod;
    const saveButtons = form.querySelectorAll('button[type="submit"]');
    saveButtons.forEach((button) => {
      button.disabled = true;
      button.dataset.originalText = button.textContent;
      button.textContent = "Saving…";
    });
    try {
      await apiRequest(endpoint, {
        method,
        body: JSON.stringify(formValues(form)),
      });
      notify(successMessage);
      window.setTimeout(() => redirectWithNotice(successUrl, successMessage), 350);
    } catch (error) {
      if (error instanceof ApiError) displayFormErrors(form, error.payload, error.message);
      else displayFormErrors(form, null, `Could not connect to the API: ${error.message}`);
      notify(error.message, true);
    } finally {
      saveButtons.forEach((button) => {
        button.disabled = false;
        if (button.dataset.originalText) button.textContent = button.dataset.originalText;
      });
    }
  });
}

async function deleteRecord(type, id, button) {
  if (!window.confirm(`Delete this ${type}? This action cannot be undone.`)) return;
  button.disabled = true;
  try {
    await apiRequest(`/${type === "department" ? "departments" : "students"}/${id}/`, {
      method: "DELETE",
    });
    notify(`${type === "department" ? "Department" : "Student"} deleted.`);
    if (page === "detail") {
      window.location.assign(type === "department" ? "/departments/" : "/students/");
    } else if (type === "department") {
      await loadDepartments();
    } else {
      await loadStudents();
    }
  } catch (error) {
    notify(error.message, true);
    button.disabled = false;
  }
}

function bindDeleteButtons() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-type]");
    if (button) deleteRecord(button.dataset.deleteType, button.dataset.id, button);
  });
}

async function loadDetail() {
  const details = document.querySelector("#record-details");
  const errorBox = document.querySelector("#detail-error");
  const title = document.querySelector("#record-title");
  const subtitle = document.querySelector("#record-subtitle");
  const actions = document.querySelector("#record-actions");
  const endpoint = recordType === "student" ? `/students/${recordId}/` : `/departments/${recordId}/`;
  try {
    const record = await apiRequest(endpoint);
    details.replaceChildren();
    const fields = recordType === "student"
      ? [
          ["Roll number", record.roll_number], ["Email", record.email],
          ["Phone", record.phone_number], ["Date of birth", record.date_of_birth],
          ["Gender", record.gender], ["Department", record.department_name],
          ["Course", record.course_name], ["Admission date", record.admission_date],
          ["Percentage", `${record.percentage}%`], ["Status", record.student_status],
          ["Address", record.address, true],
        ]
      : [
          ["Department code", record.department_code], ["Head of department", record.hod_name],
          ["Email", record.email], ["Contact number", record.contact_number],
          ["Established", record.established_date], ["Enrolled students", record.student_count],
          ["Status", record.is_active ? "Active" : "Inactive"],
          ["Description", record.description || "—", true],
        ];
    title.textContent = recordType === "student"
      ? `${record.first_name} ${record.last_name}`
      : record.department_name;
    subtitle.textContent = recordType === "student"
      ? `${record.roll_number} · ${record.department_name}`
      : `${record.department_code} · Department details`;
    for (const [label, value, wide] of fields) {
      const field = node("div", `detail-item${wide ? " detail-item-wide" : ""}`);
      field.append(node("span", "", label));
      const valueNode = node("strong");
      if (label === "Status") valueNode.append(statusBadge(
        recordType === "student" ? record.student_status : null,
        recordType === "department" && record.is_active,
      ));
      else valueNode.textContent = String(value ?? "—");
      field.append(valueNode);
      details.append(field);
    }
    const edit = link(
      recordType === "student" ? `/students/${record.id}/edit/` : `/departments/${record.id}/edit/`,
      "Edit record",
    );
    edit.className = "button button-primary";
    const remove = node("button", "button button-danger", "Delete");
    remove.type = "button";
    remove.dataset.deleteType = recordType;
    remove.dataset.id = record.id;
    actions.append(edit, remove);
    actions.hidden = false;
  } catch (error) {
    title.textContent = "Record unavailable";
    errorBox.textContent = error.message;
    errorBox.hidden = false;
    details.replaceChildren();
  }
}

function initialize() {
  showNoticeFromUrl();
  bindDeleteButtons();
  if (page === "dashboard") loadDashboard();
  if (page === "departments") {
    document.querySelector("#department-search-form").addEventListener("submit", (event) => {
      event.preventDefault();
      loadDepartments();
    });
    loadDepartments();
  }
  if (page === "students") {
    document.querySelector("#student-search-form").addEventListener("submit", (event) => {
      event.preventDefault();
      loadStudents();
    });
    Promise.all([loadStudentFilters(), loadStudents()]).catch((error) => notify(error.message, true));
  }
  if (page === "department-form") {
    const form = document.querySelector("#department-form");
    bindForm(form, form.dataset.recordId ? `/departments/${form.dataset.recordId}/` : "/departments/", form.dataset.recordId ? "PUT" : "POST", "Department saved.", "/departments/");
    loadDepartmentForm(form).catch((error) => displayFormErrors(form, null, error.message));
  }
  if (page === "student-form") {
    const form = document.querySelector("#student-form");
    bindForm(form, form.dataset.recordId ? `/students/${form.dataset.recordId}/` : "/students/", form.dataset.recordId ? "PUT" : "POST", "Student saved.", "/students/");
    loadStudentForm(form).catch((error) => displayFormErrors(form, null, error.message));
  }
  if (page === "detail") loadDetail();
}

initialize();
