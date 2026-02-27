const axios = require("axios");
const fs = require("fs");
const path = require("path");

module.exports = {
  config: {
    name: "flux",
    version: "3.0",
    author: "Vydron1122",
    countDown: 15,
    role: 0,
    category: "image",
    description: {
      en: "🎨 Generate AI images from text prompts (Free API)"
    },
    guide: {
      en: "{pn} <prompt>\nExample: {pn} beautiful sunset over mountains"
    }
  },

  onStart: async function ({ message, args, event, api }) {
    if (!args.length) {
      return message.reply("❌ Please provide a prompt!\nExample: flux beautiful sunset over mountains");
    }

    const prompt = args.join(" ");
    const cacheDir = path.join(__dirname, "cache");
    const filePath = path.join(cacheDir, `flux_${Date.now()}.png`);

    // cache folder তৈরি
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }

    try {
      // Pollinations API (কোন API কী লাগে না)
      const imageUrl = `https://pollinations.ai/p/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true`;

      // ইমেজ ডাউনলোড করার আগেই একটা মেসেজ পাঠাই
      const processingMsg = await message.reply(`⏳ Generating image for: "${prompt}"...\n⏰ This may take 30-60 seconds. Please wait...`);

      // ইমেজ ডাউনলোড
      const response = await axios.get(imageUrl, { 
        responseType: "arraybuffer",
        timeout: 120000 // 2 মিনিট timeout
      });

      // ফাইল সেভ
      fs.writeFileSync(filePath, Buffer.from(response.data));

      // প্রথম মেসেজ ডিলিট না করে ইমেজ পাঠাই
      await message.reply({
        body: `🎨 **Generated Image** 🎨\n━━━━━━━━━━━━━━\n💬 **Prompt:** ${prompt}\n━━━━━━━━━━━━━━\n✨ Here's your image baby! 😘`,
        attachment: fs.createReadStream(filePath)
      });

      // তারপর ওয়েটিং মেসেজ ডিলিট করি (ইমেজ পাঠানোর পর)
      if (processingMsg?.messageID) {
        try {
          await api.unsendMessage(processingMsg.messageID);
        } catch (e) {}
      }

      // ১ মিনিট পর cache থেকে ফাইল ডিলিট
      setTimeout(() => {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }, 60000);

    } catch (err) {
      console.error("Flux Error:", err);

      // Error message
      let errorMsg = "❌ Failed to generate image.\n";

      if (err.message.includes("timeout")) {
        errorMsg += "⏱️ Request timeout (120s). The server is taking too long.\n";
        errorMsg += "💡 Try a simpler prompt or try again later.";
      } else if (err.message.includes("404")) {
        errorMsg += "🔴 API service unavailable. Please try later.";
      } else if (err.message.includes("ECONNREFUSED") || err.message.includes("ENOTFOUND")) {
        errorMsg += "🌐 Network error. Check your internet connection.";
      } else {
        errorMsg += `⚠️ ${err.message}`;
      }

      // cache থেকে ফাইল ডিলিট (যদি থাকে)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      return message.reply(errorMsg);
    }
  }
};