const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT||3000;

// यहाँ अपनी Groq API Key डालें (डबल कोट्स के अंदर)
const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
    try {
        const userMessage = req.body.message;
        if (!userMessage) {
            return res.status(400).json({ error: "Kripya kuch likhein." });
        }

const url = "https://api.groq.com" + "/openai/v1/chat/completions";
const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + GROQ_API_KEY
            },
            body: JSON.stringify({
                model: "openai/gpt-oss-20b",
                messages: [{ role: "user", content: userMessage }]
            })
        });

        const data = await response.json();

        if (data.choices && data.choices[0] && data.choices[0].message) {
            const aiReply = data.choices[0].message.content;
            res.json({ reply: aiReply });
        } else {
            console.log("Groq Error:", data);
            res.status(500).json({ error: "AI se jawab nahi mila. Apni API Key check karein." });
        }
    } catch (error) {
        console.error("Server Error:", error);
        res.status(500).json({ error: "Server mein samasya aa gayi hai." });
    }
});

app.listen(PORT, () => {
    console.log("Server is running on: http://localhost:" + PORT);
});