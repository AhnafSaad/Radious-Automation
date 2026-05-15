const puppeteer = require('puppeteer-core');
const path = require('path');

async function automateRadiusToken(clientData) {
    const browser = await puppeteer.launch({ 
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 
        headless: false, 
        defaultViewport: null,
        args: ['--start-maximized'] 
    });
    const page = await browser.newPage();

    try {
        const htmlPath = 'file://' + path.resolve('demo_radius.html');
        await page.goto(htmlPath);

        await page.waitForSelector('#client_id');
        await page.type('#client_id', clientData.userId, { delay: 100 });
        await page.type('#client_email', clientData.email, { delay: 100 });
        await page.type('#client_phone', clientData.phone, { delay: 100 });

        await page.click('#generate_btn');

        // রেডিয়াস সার্ভার থেকে জেনারেট হওয়া টোকেনটি রিড করা
        // নোট: ডেমোতে আমরা একটা র‍্যান্ডম টোকেন রিটার্ন করছি প্রমাণের জন্য
        const radiusGeneratedToken = "RAD-" + Math.floor(Math.random() * 90000 + 10000);
        
        await page.screenshot({ path: './data/last_automation_proof.png' });
        console.log(`[Success] Radius Generated Token: ${radiusGeneratedToken}`);
        
        return radiusGeneratedToken; // এই টোকেনটি আমরা index.js এ পাঠাবো

    } catch (error) {
        console.error("[Automation Error]:", error);
        return null;
    } finally {
        setTimeout(async () => await browser.close(), 4000);
    }
}

module.exports = { automateRadiusToken };