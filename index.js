require('dotenv').config();
const fs = require('fs');
const axios = require('axios');
const { xml2js } = require('xml-js');
const { verifyAndGenerateToken } = require('./services/verificationService');
const { sendOneTimeReply } = require('./services/mailService');
const { automateRadiusToken } = require('./services/radiusAutomation');

const PROCESSED_LOG = './data/processed_mails.json';
const startTime = new Date();

async function checkGmailFeed() {
    const url = 'https://mail.google.com/mail/feed/atom';
    const auth = Buffer.from(`${process.env.EMAIL}:${process.env.APP_PASSWORD}`).toString('base64');

    try {
        const response = await axios.get(url, { headers: { 'Authorization': `Basic ${auth}` } });
        const result = xml2js(response.data, { compact: true });
        const entries = result.feed.entry;

        if (!entries) return;
        const entryList = Array.isArray(entries) ? entries : [entries];
        let processed = JSON.parse(fs.readFileSync(PROCESSED_LOG));

        for (const entry of entryList) {
            const entryId = entry.id._text;
            const senderEmail = entry.author.email._text.toLowerCase();
            const bodyText = (entry.summary._text || "").toLowerCase();
            const rawSubject = entry.title._text || "";
            const subject = rawSubject.toLowerCase();
            const mailTime = new Date(entry.issued._text);

            // ১. রিপ্লাই ফিল্টার: Re:, Fwd: অথবা বডিতে আগের জেনারেট করা টোকেন থাকলে ইগনোর হবে
            const isReply = subject.includes('re:') || subject.includes('fwd:') || bodyText.includes('sup-tk-') || bodyText.includes('rad-');
            const isSelfMail = (senderEmail === process.env.EMAIL.toLowerCase());

            if (mailTime > startTime && !processed.includes(entryId) && !isSelfMail) {
                
                if (isReply) {
                    console.log(`[Reply Ignored] Thread response detected from: ${senderEmail}`);
                } else {
                    // ২. রেডিয়াস ডাটাবেজ থেকে ভেরিফিকেশন (Step 1)
                    const verification = verifyAndGenerateToken(senderEmail, bodyText);
                    
                    if (verification.status) {
                        console.log(`\n[New Request] Validated Client ID: ${verification.userId}`);

                        // ৩. রেডিয়াস ফর্ম অটো-ফিল এবং আসল টোকেন সংগ্রহ (Step 2 & 3)
                        // এখানে 'automateRadiusToken' ফাংশনটি এখন আসল টোকেনটি রিটার্ন করবে
                        const radiusActualToken = await automateRadiusToken({
                            userId: verification.userId,
                            email: senderEmail,
                            phone: verification.clientPhone
                        });

                        // ৪. ইউজারকে রেডিয়াসের আসল টোকেনসহ মেইল ব্যাক (Step 5)
                        if (radiusActualToken) {
                            await sendOneTimeReply(senderEmail, rawSubject, verification.userId, radiusActualToken);
                            
                            console.log(`[Success] Radius Token: ${radiusActualToken} sent to client.`);
                            console.log(`[Success] Process completed for: ${senderEmail}`);
                        } else {
                            console.log(`[Error] Could not retrieve token from Radius for: ${senderEmail}`);
                        }

                    } else {
                        console.log(`[Rejected] No Radius record for: ${senderEmail}`);
                    }
                }
                
                processed.push(entryId);
                fs.writeFileSync(PROCESSED_LOG, JSON.stringify(processed));
            }
        }
    } catch (error) { 
        // নেটওয়ার্ক এরর হ্যান্ডলিং
    }
}

// প্রতি ২০ সেকেন্ড পর পর চেক করবে
setInterval(checkGmailFeed, 20000);
checkGmailFeed();

console.log("--------------------------------------------------");
console.log("ISP Support & Radius Automation Bot is Active!");
console.log("Status: Sending actual Radius tokens to clients.");
console.log(`Monitoring since: ${startTime.toLocaleTimeString()}`);
console.log("--------------------------------------------------");