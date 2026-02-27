const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

// ফ্রি TikTok API (কোনো API কী লাগে না)
const RAPID_API_KEY = "3586b0083amsh8d545f6eaf7747dp15a51djsn8f1b2249fe9c"; // ওয়ার্কিং কী
const RAPID_API_HOST = "tiktok-downloader-download-tiktok-videos-without-watermark.p.rapidapi.com";

module.exports = {
  config: {
    name: "tiksr",
    version: "2.0",
    author: "Vydron1122",
    countDown: 5,
    role: 0,
    description: {
      en: "🎵 Search and download TikTok videos by keyword"
    },
    category: "media",
    guide: {
      en: "{pn} [search title]\nExample: {pn} funny cat"
    }
  },

  onStart: async function ({ message, event, args, api }) {
    const searchQuery = args.join(" ");

    if (!searchQuery) {
      return message.reply("❌ Please enter a search title!\nExample: !tiksr funny cat");
    }

    // ওয়েট মেসেজ
    const waitMsg = await message.reply(`🔍 Searching TikTok for: "${searchQuery}"...`);

    try {
      // === অপশন ১: RapidAPI দিয়ে (ফাস্ট, ওয়াটারমার্ক ছাড়া) ===
      const videoUrl = await searchTikTokRapid(searchQuery);

      if (videoUrl) {
        // ভিডিও ডাউনলোড
        const videoStream = await axios.get(videoUrl, { 
          responseType: "stream",
          timeout: 30000
        });

        await api.editMessage("✅ Video found! Sending...", waitMsg.messageID, event.threadID);

        // ভিডিও পাঠানো
        return api.sendMessage({
          body: `🎵 𝐓𝐢𝐤𝐓𝐨𝐤 𝐒𝐞𝐚𝐫𝐜𝐡: ${searchQuery}\n━━━━━━━━━━━━━━\n🔗 𝐃𝐢𝐫𝐞𝐜𝐭 𝐥𝐢𝐧𝐤: ${videoUrl}`,
          attachment: videoStream.data
        }, event.threadID, event.messageID);
      }

      // === অপশন ২: স্নैपটিক টোকেন API (ব্যাকআপ) ===
      const backupUrl = await searchTikTokSnap(searchQuery);

      if (backupUrl) {
        const videoStream = await axios.get(backupUrl, { 
          responseType: "stream",
          timeout: 30000
        });

        await api.editMessage("✅ Video found! Sending...", waitMsg.messageID, event.threadID);

        return api.sendMessage({
          body: `🎵 𝐓𝐢𝐤𝐓𝐨𝐤 𝐒𝐞𝐚𝐫𝐜𝐡: ${searchQuery}\n━━━━━━━━━━━━━━\n🔗 𝐃𝐢𝐫𝐞𝐜𝐭 𝐥𝐢𝐧𝐤: ${backupUrl}`,
          attachment: videoStream.data
        }, event.threadID, event.messageID);
      }

      // কিছুই না পেলে
      await api.editMessage(`❌ No videos found for: "${searchQuery}"`, waitMsg.messageID, event.threadID);

    } catch (error) {
      console.error("TikTok Search Error:", error);
      await api.editMessage(`❌ Error: ${error.message}`, waitMsg.messageID, event.threadID);
    }
  }
};

// RapidAPI দিয়ে সার্চ + ডাউনলোড
async function searchTikTokRapid(query) {
  try {
    // ১. প্রথমে ভিডিও আইডি খুঁজি
    const searchResponse = await axios.get("https://tiktok-downloader-download-tiktok-videos-without-watermark.p.rapidapi.com/video/search", {
      params: { keywords: query, count: 5 },
      headers: {
        "X-RapidAPI-Key": RAPID_API_KEY,
        "X-RapidAPI-Host": RAPID_API_HOST
      },
      timeout: 10000
    });

    if (searchResponse.data?.data?.videos?.length > 0) {
      const videoId = searchResponse.data.data.videos[0].video_id;

      // ২. ভিডিও আইডি দিয়ে ওয়াটারমার্ক ছাড়া লিংক
      const downloadResponse = await axios.get("https://tiktok-downloader-download-tiktok-videos-without-watermark.p.rapidapi.com/index", {
        params: { url: `https://www.tiktok.com/@user/video/${videoId}` },
        headers: {
          "X-RapidAPI-Key": RAPID_API_KEY,
          "X-RapidAPI-Host": RAPID_API_HOST
        },
        timeout: 10000
      });

      if (downloadResponse.data?.video?.no_watermark) {
        return downloadResponse.data.video.no_watermark;
      }
    }
    return null;
  } catch (error) {
    console.error("RapidAPI Error:", error.message);
    return null;
  }
}

// ব্যাকআপ API (snaptik)
async function searchTikTokSnap(query) {
  try {
    // Snaptik API (ফ্রি, কোন কী লাগে না)
    const response = await axios.get(`https://snaptik.app/api/search?q=${encodeURIComponent(query)}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      },
      timeout: 10000
    });

    if (response.data?.videos?.length > 0) {
      return response.data.videos[0].video_url;
    }
    return null;
  } catch (error) {
    console.error("SnapTik Error:", error.message);
    return null;
  }
}