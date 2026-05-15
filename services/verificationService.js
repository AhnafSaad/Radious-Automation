const RADIUS_DB = './data/mock_radius_db.json';

const verifyAndGenerateToken = (senderEmail, bodyText) => {
    const mockRadiusDB = JSON.parse(fs.readFileSync(RADIUS_DB));
    const text = bodyText.toLowerCase();

    // মেইল, আইডি বা ফোন নম্বর—যেকোনো একটি মিললেই ভেরিফাইড
    let user = mockRadiusDB.find(u => 
        u.email.toLowerCase() === senderEmail || 
        text.includes(u.id) || 
        text.includes(u.phone)
    );

    if (user) {
        const token = "SUP-TK-" + Math.floor(Math.random() * 90000 + 10000);
        return { 
            status: true, 
            userId: user.id, 
            token: token, 
            clientPhone: user.phone 
        };
    }
    return { status: false };
};

module.exports = { verifyAndGenerateToken };