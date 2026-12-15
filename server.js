const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.use(cors());
// फोटो अपलोड करने के लिए लिमिट 10MB तक बढ़ाई गई है
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
    try {
        const { message, image, history } = req.body;
        if (!message && !image) {
            return res.status(400).json({ error: "Kripya kuch likhein ya photo chunein." });
        }

        const url = "https://api.groq.com" + "/openai/v1/chat/completions";
        
        // अगर फोटो है तो Vision मॉडल, वरना सामान्य तेज़ मॉडल
        let selectedModel = "openai/gpt-oss-20b";
        let apiMessages = [];

        if (image) {
            selectedModel = "meta-llama/llama-4-scout-17b-16e-instruct";
            apiMessages = [
                {
                    role: "user",
                    content: [
                        { type: "text", text: message || "Is photo ke bare mein vistaar se batao." },
                        { type: "image_url", image_url: { url: image } }
                    ]
                }
            ];
        } else {
            // पुरानी बातचीत याद रखने के लिए history जोड़ें
            if (Array.isArray(history)) {
                apiMessages = history.slice(-6);
            }
            apiMessages.push({ role: "user", content: message });
        }

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + GROQ_API_KEY
            },
            body: JSON.stringify({
                model: selectedModel,
                messages: apiMessages
            })
        });

        const data = await response.json();

        if (data.choices && data.choices[0] && data.choices[0].message) {
            const aiReply = data.choices[0].message.content;
            res.json({ reply: aiReply });
        } else {
            console.log("Groq API Error:", JSON.stringify(data));
            const errMsg = data.error ? data.error.message : "AI se jawab nahi mila.";
            res.status(500).json({ error: "Error: " + errMsg });
        }
    } catch (error) {
        console.error("Server Error:", error);
        res.status(500).json({ error: "Server mein samasya aa gayi hai." });
    }
});

app.listen(PORT, () => {
    console.log("Server is running on port: " + PORT);
});