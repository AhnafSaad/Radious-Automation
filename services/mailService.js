async function sendOneTimeReply(to, subject, userId, token) {
    let transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL,
            pass: process.env.APP_PASSWORD
        }
    });

    let mailOptions = {
        from: process.env.EMAIL,
        to: to,
        subject: `[Support Ticket] ${subject}`,
        text: `সম্মানিত গ্রাহক,\n\nআপনার আইডি (${userId}) সফলভাবে ভেরিফাই করা হয়েছে।\nআপনার জন্য একটি নতুন টোকেন জেনারেট করা হয়েছে: ${token}\n\nএটি সফলভাবে রেডিয়াস ও টিকেট সার্ভারে এন্ট্রি হয়েছে। শীঘ্রই প্রতিনিধি যোগাযোগ করবেন। ধন্যবাদ।`
    };

    try {
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error("Mail Error:", error);
        return false;
    }
}

module.exports = { sendOneTimeReply };