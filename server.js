const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/api/chat', async (req, res) => {
    try {
        const { message, image, history } = req.body;
        if (!message && !image) {
            return res.status(400).json({ error: "Kripya kuch likhein ya photo chunein." });
        }

        const apiUrl = ['https:/', 'api.groq' + '.com', 'openai', 'v1', 'chat', 'completions'].join('/');
        let selectedModel = "openai/gpt-oss-20b";
        let apiMessages = [];
        const lowerMsg = (message || "").toLowerCase();
        const isEditReq = image && (lowerMsg.includes('edit') || lowerMsg.includes('background') || lowerMsg.includes('badal') || lowerMsg.includes('change') || lowerMsg.includes('banao') || lowerMsg.includes('piche') || lowerMsg.includes('hata'));

        if (image) {
            selectedModel = "meta-llama/llama-4-scout-17b-16e-instruct";
            const promptInstruction = isEditReq
                ? "Look at the main subject in this image (person, object, pose, clothes) and combine it with the user's editing request: '" + message + "'. Write ONLY a detailed English image generation prompt (under 35 words) describing the exact subject with the new background/edit. Do not add any extra talk."
                : (message || "Is photo ke bare mein vistaar se batao.");
            apiMessages = [{ role: "user", content: [{ type: "text", text: promptInstruction }, { type: "image_url", image_url: { url: image } }] }];
        } else {
            if (Array.isArray(history)) apiMessages = history.slice(-6);
            apiMessages.push({ role: "user", content: message });
        }

        const response = await fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": "Bearer " + GROQ_API_KEY },
            body: JSON.stringify({ model: selectedModel, messages: apiMessages })
        });

        const data = await response.json();
        if (data.choices && data.choices[0]) {
            const replyText = data.choices[0].message.content;
            if (isEditReq) {
                return res.json({ editedPrompt: replyText.trim() });
            }
            res.json({ reply: replyText });
        } else {
            const errMsg = data.error ? data.error.message : "AI se jawab nahi mila.";
            res.status(500).json({ error: "Error: " + errMsg });
        }
    } catch (error) {
        console.error("Server Error:", error);
        res.status(500).json({ error: "Server mein dikkat aayi hai." });
    }
});

app.listen(PORT, () => {
    console.log("Server is running on port: " + PORT);
});
