function uploadCSV() {
  const fileInput = document.getElementById("csvFile");
  const status = document.getElementById("status");

  if (!fileInput.files.length) {
    status.style.color = "red";
    status.innerText = "❌ Please select a CSV file";
    return;
  }

  const formData = new FormData();
  formData.append("csv", fileInput.files[0]);

  status.style.color = "#333";
  status.innerText = "⏳ Processing CSV, please wait...";

  fetch("/upload-csv", {
    method: "POST",
    body: formData
  })
    .then(res => res.text())
    .then(msg => {
      status.style.color = "green";
      status.innerText = msg;
    })
    .catch(() => {
      status.style.color = "red";
      status.innerText = "❌ Upload failed";
    });
}
