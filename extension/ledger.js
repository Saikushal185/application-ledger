const state = document.querySelector("#state");
async function loadLedger() {
  const records = Object.entries(await chrome.storage.local.get(null))
    .filter(([key]) => key.startsWith("application."))
    .sort((a, b) => b[1].recorded.localeCompare(a[1].recorded));
  state.textContent = records.length ? "" : "No applications recorded yet.";
  for (const [key, row] of records) {
    const card = document.querySelector("template").content.cloneNode(true);
    card.querySelector("h2").textContent = row.title;
    card.querySelector(".date").textContent = row.stage + " · " + new Date(row.recorded).toLocaleString();
    const form = card.querySelector("form");
    form.elements.company.value = row.company;
    form.elements.role.value = row.role;
    function showResponses(notes) {
      form.querySelector("ul").replaceChildren(...notes.map(note => {
        const item = document.createElement("li");
        item.textContent = new Date(note.date).toLocaleString() + " · " + note.text;
        return item;
      }));
    }
    showResponses(row.responses);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const button = form.querySelector("button");
      button.disabled = true;
      const status = form.querySelector("[role=status]");
      try {
        await navigator.locks.request(key, async () => {
          const current = (await chrome.storage.local.get(key))[key];
          const note = form.elements.response.value.trim();
          if (note) current.responses.push({date: new Date().toISOString(), text: note});
          for (const field of ["role", "company"]) {
            if (form.elements[field].value.trim() !== row[field]) current[field] = form.elements[field].value.trim();
          }
          await chrome.storage.local.set({[key]: current});
          Object.assign(row, current);
          for (const field of ["role", "company"]) form.elements[field].value = current[field];
          showResponses(current.responses);
          form.elements.response.value = "";
          status.textContent = " Saved";
        });
      } catch {
        status.textContent = " Save failed. Please retry.";
      } finally {
        button.disabled = false;
      }
    });
    document.querySelector("main").append(card);
  }
}
loadLedger().catch(() => {state.textContent = "Could not read local applications.";});
