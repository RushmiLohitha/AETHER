function switchTab(tabId) {
    // Hide all sections
    document.querySelectorAll('.input-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    
    // Show selected
    document.getElementById(tabId).classList.add('active');
    event.target.classList.add('active');
    
    // Reset result
    const resBox = document.getElementById('result-display');
    resBox.classList.remove('visible', 'status-safe', 'status-danger');
    document.getElementById('status-text').innerText = "SYSTEM READY";
    document.getElementById('details-text').innerText = "Waiting for input stream...";
}

async function scan(endpoint, inputId) {
    const inputVal = document.getElementById(inputId).value;
    if(!inputVal) return alert("INPUT DATA REQUIRED");

    const statusText = document.getElementById('status-text');
    const detailsText = document.getElementById('details-text');
    const resBox = document.getElementById('result-display');

    // Simulate scanning effect
    statusText.innerText = "SCANNING...";
    detailsText.innerText = "Decrypting packets...";
    resBox.classList.add('visible');

    let payload = {};
    if(endpoint === 'scan_phone') payload = { number: inputVal };
    else if(endpoint === 'predict_email') payload = { content: inputVal };
    else payload = { message: inputVal };

    try {
        const response = await fetch(`/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await response.json();

        // Update UI based on result
        if(data.result === "SPAM" || data.result === "MALICIOUS" || data.result === "DANGER") {
            resBox.className = "result-box visible status-danger";
            statusText.innerText = "THREAT DETECTED";
        } else {
            resBox.className = "result-box visible status-safe";
            statusText.innerText = "SECURE";
        }

        if(data.confidence) {
            detailsText.innerText = `Confidence Level: ${data.confidence}%`;
        } else if (data.risk) {
            detailsText.innerText = `Risk Level: ${data.risk}% | ${data.reason}`;
        }

    } catch (error) {
        console.error(error);
        statusText.innerText = "ERROR";
    }
}