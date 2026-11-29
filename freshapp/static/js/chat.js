let months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'July', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
let fillText = ['Spill the tea! 🍵', "How ya doin'? 😉", 'Where should we start? 🤭', "What's on your mind??", "You're here 🎊", "Oh, welcome in!", "Hey there 💐", "Hurry in!"]
let currentAbortController = null;


document.addEventListener('DOMContentLoaded', () => {
    // Activate sidebar link
    // document.getElementById('sidebar-chat-link').className = 'nav-link active';

    window.scrollTo(0, document.body.scrollHeight);

    const csrfToken = document.querySelector('input[name="csrfmiddlewaretoken"]').value;

    document.getElementById('send-btn').addEventListener('click', async (event) => {
        if (currentAbortController) {
            currentAbortController.abort();
            return;
        }

        currentAbortController = new AbortController();
        setButtonStopMode();

        let chatFiller = document.getElementById('chat-filler');
        chatFiller.style.display = 'none';

        const sentMessageContainer = document.getElementById('sent-messages');
        const userInput = document.getElementById('user-input');
        const userPrompt = userInput.value;

        const userMsgElement = document.createElement('div');
        userMsgElement.className = 'message-container user-message';
        const userPre = document.createElement('pre');
        userPre.className = 'message-text';
        userPre.textContent = userPrompt;
        userMsgElement.appendChild(userPre);
        sentMessageContainer.appendChild(userMsgElement);

        const userTimeElement = document.createElement('p');
        userTimeElement.className = 'user-message-time';

        let date = new Date();
        date = `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}, ${date.toLocaleString([], { hour: "2-digit", minute: "2-digit" })}`;

        userTimeElement.textContent = date;
        sentMessageContainer.appendChild(userTimeElement);

        // Create HTML for AI response
        const outputElement = document.createElement('div');
        outputElement.className = "message-container";
        sentMessageContainer.appendChild(outputElement);

        userInput.value = "";

        const outputText = document.createElement('pre');
        outputText.className = 'message-text';
        outputText.innerHTML = `<img src='../static/img/3-dots-bounce.svg'>`;
        outputElement.appendChild(outputText);

        window.scrollTo(0, document.body.scrollHeight);

        // fetch for Flask backend API
        try {
            const response = await fetch("/api/respond-chat/", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfToken
                },
                body: JSON.stringify({ userMessage: userPrompt, userLocalTime: date }),
                signal: currentAbortController.signal
            });
            outputText.innerHTML = "";
            const contentType = response.headers.get("content-type") || "";

            // Handling standard JSON responses
            if (contentType.includes('application/json')) {
                const data = await response.json();

                if (!response.ok || data.error) {
                    throw new Error(data.error || "Error: couldn't generate a response.");
                }

                if (data.result) {
                    appendBotTimestamp(sentMessageContainer);
                    outputText.textContent = "";
                    await typeResult(outputText, data.result);
                }
                return;
            }

            if (!response.ok || !response.body) {
                throw new Error("Error: couldn't generate a response.");
            }

            appendBotTimestamp(sentMessageContainer);
            outputText.textContent = "";

            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let buffer = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const events = buffer.split("\n\n");
                buffer = events.pop();

                for (const event of events) {
                    if (!event.startsWith("data: ")) continue;

                    const dataStr = event.slice(6).trim();
                    if (dataStr === "[DONE]") {
                        return;
                    }

                    const parsed = JSON.parse(dataStr);
                    if (parsed.error) {
                        throw new Error(parsed.error);
                    }
                    if (parsed.content) {
                        outputText.textContent += parsed.content;
                        window.scrollTo(0, document.body.scrollHeight);
                    }
                }
            }
        } catch (error) {
            if (error.name === 'AbortError') {
                if (outputText.querySelector('img')) {
                    appendBotTimestamp(sentMessageContainer);
                    outputText.textContent = "(Stopped)";
                }
                return;
            }

            console.log("Error message");
            outputText.textContent = `${error}. Please try again later or let the creator know!!`;

            let alertElement = document.createElement('div');
            alertElement.className = 'fade show alert alert-danger d-flex align-items-center alert-dismissible';
            alertElement.role = 'alert';
            alertElement.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" style="margin-right: 10px;" fill="currentColor" class="bi bi-exclamation-triangle-fill" viewBox="0 0 16 16">
            <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2"/>
          </svg> ${error}.
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>`;

            document.getElementById('chat-title').prepend(alertElement);
        } finally {
            currentAbortController = null;
            setButtonSendMode();
        }
    });

    document.getElementById('refresh-chat-btn').addEventListener('click', async (event) => {
        try {
            const url = event.target.getAttribute('data-url');
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfToken
                }
            });

            console.log(response);

            let alertElement = document.createElement('div');
            alertElement.className = 'fade show alert alert-success d-flex align-items-center alert-dismissible';
            alertElement.role = 'alert';
            alertElement.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-check-lg" viewBox="0 0 16 16" style="margin-right: 10px;">
                <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z"/>
            </svg>
            Chat was successfully refreshed.
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>`;
            document.getElementById('chat-title').after(alertElement);

            document.getElementById('sent-messages').innerHTML = "";

        } catch (error) {
            let alertElement = document.createElement('div');
            alertElement.className = 'fade show alert alert-danger d-flex align-items-center alert-dismissible';
            alertElement.role = 'alert';
            alertElement.innerHTML = `Error refreshing the chat.
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>`;

            document.getElementById('chat-title').prepend(alertElement);
        }

        let refreshChatModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('refreshChatModal'));
        refreshChatModal.hide();

        fillChat();
    });

    document.querySelectorAll('.user-message-time, .message-time').forEach(el => {
        const rawTime = el.textContent.trim();
        if (rawTime.includes('T')) {
            const d = new Date(rawTime);
            el.textContent = `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${d.toLocaleString([], { hour: "2-digit", minute: "2-digit" })}`;
        }
    });

    fillChat();
});

let i = 0;
let speed = 104;

function typeResult(outputTextElement, result) {
    setButtonStopMode();

    return new Promise((resolve) => {
        function type() {
            if (currentAbortController?.signal.aborted) {
                resolve();
                return;
            }

            if (i < result.length) {
                outputTextElement.textContent += result[i];
                i++;
                setTimeout(type, speed);
            }
            else {
                i = 0;
                resolve();

                setButtonSendMode();
            }
        }
        type();
    });
}

function setButtonStopMode() {
    const sendBtn = document.getElementById('send-btn');
    sendBtn.disabled = false;
    sendBtn.title = "Stop generating";

    sendBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-square-fill" viewBox="0 0 16 16">
        <path d="M0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2z"/>
    </svg>`;
}

function setButtonSendMode() {
    const sendBtn = document.getElementById('send-btn');
    sendBtn.disabled = false;
    sendBtn.title = "Send message";

    sendBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-send"
    viewBox="0 0 16 16">
    <path
        d="M15.854.146a.5.5 0 0 1 .11.54l-5.819 14.547a.75.75 0 0 1-1.329.124l-3.178-4.995L.643 7.184a.75.75 0 0 1 .124-1.33L15.314.037a.5.5 0 0 1 .54.11ZM6.636 10.07l2.761 4.338L14.13 2.576zm6.787-8.201L1.591 6.602l4.339 2.76z" />
    </svg>`;
}

function fillChat() {
    let chatFiller = document.getElementById('chat-filler');
    if (document.getElementsByClassName('message-container').length < 1) {
        chatFiller.style.display = 'block';
    } else {
        chatFiller.style.display = 'none';
    }

    chatFiller.querySelector('span')?.remove();

    const span = document.createElement('span');
    let randomText = fillText[Math.floor(Math.random() * fillText.length)];
    span.textContent = randomText;

    chatFiller.appendChild(span);
}

function appendBotTimestamp(container) {
    const botTimeElement = document.createElement('p');
    botTimeElement.className = 'message-time';

    const now = new Date();
    botTimeElement.textContent = `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}, ${now.toLocaleString([], { hour: "2-digit", minute: "2-digit" })}`;
    container.appendChild(botTimeElement);
}