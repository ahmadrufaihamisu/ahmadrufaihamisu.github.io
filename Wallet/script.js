/* =====================================================
   ARH WALLET JAVASCRIPT
   ===================================================== */


/* ==================== ELEMENTS ==================== */

const auth = document.getElementById("auth");

const wallet = document.getElementById("wallet");

const authTitle =
    document.getElementById("authTitle");

const switchText =
    document.getElementById("switchText");

const authBtn =
    document.getElementById("authBtn");

const nameInput =
    document.getElementById("nameInput");

const phoneInput =
    document.getElementById("phoneInput");

const passwordInput =
    document.getElementById("passwordInput");

const topProfile =
    document.getElementById("topProfile");

const balanceEl =
    document.getElementById("balance");

const txList =
    document.getElementById("txList");

const profileInfo =
    document.getElementById("profileInfo");

const receiptArea =
    document.getElementById("receiptArea");

const receiptText =
    document.getElementById("receiptText");

const settingsMenu =
    document.getElementById("settingsMenu");


/* ==================== VARIABLES ==================== */

let mode = "signup";

let currentUser = null;

let currentReceipt = null;

let balanceVisible = true;


/* ==================== GET USERS ==================== */

function getUsers() {

    try {

        return JSON.parse(
            localStorage.getItem("users")
        ) || [];

    } catch (error) {

        return [];

    }

}


/* ==================== SAVE USER ==================== */

function save() {

    if (!currentUser) {
        return;
    }

    let users = getUsers();

    users = users.map(function(user) {

        if (
            String(user.phone) ===
            String(currentUser.phone)
        ) {

            return currentUser;

        }

        return user;

    });

    localStorage.setItem(
        "users",
        JSON.stringify(users)
    );

    localStorage.setItem(
        "login",
        currentUser.phone
    );

}


/* ==================== LOGIN / SIGNUP SWITCH ==================== */

switchText.onclick = function() {

    if (mode === "signup") {

        mode = "login";

        authTitle.innerText = "Login";

        switchText.innerText =
            "Don't have an account? Sign Up";

        nameInput.style.display = "none";

    } else {

        mode = "signup";

        authTitle.innerText = "Sign Up";

        switchText.innerText =
            "Already have account? Login";

        nameInput.style.display = "block";

    }

    nameInput.value = "";

    phoneInput.value = "";

    passwordInput.value = "";

};


/* ==================== LOGIN / SIGNUP ==================== */

authBtn.onclick = function() {

    const name =
        nameInput.value.trim();

    const phone =
        phoneInput.value.trim();

    const pass =
        passwordInput.value.trim();


    if (!phone || !pass) {

        alert(
            "Enter your phone number and password"
        );

        return;

    }


    let users = getUsers();


    /* ==================== SIGN UP ==================== */

    if (mode === "signup") {

        if (!name) {

            alert(
                "Enter your full name"
            );

            return;

        }


        const existingUser =
            users.find(function(user) {

                return (
                    String(user.phone).trim() ===
                    phone
                );

            });


        if (existingUser) {

            alert(
                "This account already exists. Please login."
            );

            return;

        }


        currentUser = {

            name: name,

            phone: phone,

            pass: pass,

            balance: 2500,

            pin: null,

            tx: []

        };


        users.push(currentUser);


        localStorage.setItem(
            "users",
            JSON.stringify(users)
        );


        localStorage.setItem(
            "login",
            phone
        );


        alert(
            "Account created successfully!"
        );


        openWallet();

        return;

    }


    /* ==================== LOGIN ==================== */

    const foundUser =
        users.find(function(user) {

            return (

                String(user.phone).trim() ===
                phone &&

                String(user.pass) ===
                pass

            );

        });


    if (!foundUser) {

        alert(
            "Wrong phone number or password"
        );

        return;

    }


    currentUser = foundUser;


    currentUser.balance =
        Number(
            currentUser.balance || 0
        );


    currentUser.tx =
        Array.isArray(currentUser.tx)
            ? currentUser.tx
            : [];


    if (
        typeof currentUser.pin ===
        "undefined"
    ) {

        currentUser.pin = null;

    }


    localStorage.setItem(
        "login",
        currentUser.phone
    );


    save();


    alert(
        "Login successful!"
    );


    openWallet();

};


/* ==================== OPEN WALLET ==================== */

function openWallet() {

    auth.classList.add("hidden");

    wallet.classList.remove("hidden");

    updateUI();

}


/* ==================== UPDATE UI ==================== */

function updateUI() {

    if (!currentUser) {
        return;
    }


    const realBalance =
        "₦" +
        Number(
            currentUser.balance || 0
        ).toFixed(2);


    if (balanceVisible) {

        balanceEl.innerText =
            realBalance;

    } else {

        balanceEl.innerText =
            "₦****";

    }


    topProfile.innerText =
        currentUser.name +
        " • " +
        currentUser.phone;


    document.getElementById(
        "balanceToggle"
    ).innerText =
        balanceVisible
            ? "👀"
            : "🙈";


    updateProfile();

}


/* ==================== SHOW / HIDE BALANCE ==================== */

function toggleBalance() {

    balanceVisible =
        !balanceVisible;

    updateUI();

}


/* ==================== SETTINGS ==================== */

function toggleSettings() {

    settingsMenu.classList.toggle(
        "hidden"
    );

}


function closeSettings() {

    settingsMenu.classList.add(
        "hidden"
    );

}


/* ==================== SHOW PAGE ==================== */

function show(id) {

    const pages = [

        "deposit",
        "send",
        "airtime",
        "electricity",
        "history",
        "profile"

    ];


    pages.forEach(function(page) {

        document
            .getElementById(page)
            .classList.add("hidden");

    });


    receiptArea.classList.add(
        "hidden"
    );


    document
        .getElementById(id)
        .classList.remove("hidden");


    closeSettings();


    if (id === "history") {

        renderHistory();

    }


    if (id === "profile") {

        updateProfile();

    }

}


/* ==================== BACK HOME ==================== */

function backHome() {

    const pages = [

        "deposit",
        "send",
        "airtime",
        "electricity",
        "history",
        "profile"

    ];


    pages.forEach(function(page) {

        document
            .getElementById(page)
            .classList.add("hidden");

    });


    receiptArea.classList.add(
        "hidden"
    );


    closeSettings();

}


/* ==================== PROFILE ==================== */

function updateProfile() {

    if (!currentUser) {
        return;
    }


    profileInfo.innerHTML =

        "<strong>Name:</strong> " +
        currentUser.name +

        "<br><strong>Account Number:</strong> " +
        currentUser.phone +

        "<br><strong>Balance:</strong> ₦" +
        Number(
            currentUser.balance || 0
        ).toFixed(2) +

        "<br><strong>Transaction PIN:</strong> " +

        (
            currentUser.pin
                ? "Created"
                : "Not created yet"
        );

}


/* ==================== REQUIRE TRANSACTION PIN ==================== */

function requirePin() {

    if (!currentUser) {

        alert(
            "Please login first."
        );

        return false;

    }


    /* FIRST TRANSACTION */

    if (!currentUser.pin) {

        let newPin =
            prompt(
                "Create your 4-digit transaction PIN"
            );


        if (newPin === null) {

            return false;

        }


        newPin =
            String(newPin).trim();


        if (
            !/^[0-9]{4}$/.test(newPin)
        ) {

            alert(
                "PIN must be exactly 4 digits"
            );

            return false;

        }


        let confirmPin =
            prompt(
                "Confirm your 4-digit transaction PIN"
            );


        if (confirmPin === null) {

            return false;

        }


        confirmPin =
            String(confirmPin).trim();


        if (newPin !== confirmPin) {

            alert(
                "PINs do not match"
            );

            return false;

        }


        currentUser.pin =
            newPin;


        save();


        alert(
            "Transaction PIN created successfully."
        );

    }


    /* EXISTING PIN */

    let enteredPin =
        prompt(
            "Enter your 4-digit transaction PIN"
        );


    if (enteredPin === null) {

        return false;

    }


    enteredPin =
        String(enteredPin).trim();


    if (
        enteredPin !==
        String(currentUser.pin)
    ) {

        return false;

    }


    return true;

}


/* ==================== CHANGE TRANSACTION PIN ==================== */

function changeTransactionPin() {

    closeSettings();


    if (!currentUser) {

        alert(
            "Please login first."
        );

        return;

    }


    if (!currentUser.pin) {

        alert(
            "You do not have a transaction PIN yet. It will be created when you make your first transaction."
        );

        return;

    }


    const oldPin =
        prompt(
            "Enter your current transaction PIN:"
        );


    if (oldPin === null) {
        return;
    }


    if (
        String(oldPin).trim() !==
        String(currentUser.pin)
    ) {

        alert(
            "Incorrect current transaction PIN."
        );

        return;

    }


    const newPin =
        prompt(
            "Enter your new 4-digit transaction PIN:"
        );


    if (newPin === null) {
        return;
    }


    const cleanNewPin =
        String(newPin).trim();


    if (
        !/^[0-9]{4}$/.test(cleanNewPin)
    ) {

        alert(
            "PIN must be exactly 4 digits."
        );

        return;

    }


    const confirmPin =
        prompt(
            "Confirm your new transaction PIN:"
        );


    if (confirmPin === null) {
        return;
    }


    if (
        cleanNewPin !==
        String(confirmPin).trim()
    ) {

        alert(
            "PINs do not match."
        );

        return;

    }


    currentUser.pin =
        cleanNewPin;


    save();


    alert(
        "Transaction PIN changed successfully."
    );


    updateProfile();

}


/* ==================== CHANGE LOGIN PASSWORD ==================== */

function changeLoginPassword() {

    closeSettings();


    if (!currentUser) {

        alert(
            "Please login first."
        );

        return;

    }


    const oldPass =
        prompt(
            "Enter your current login password:"
        );


    if (oldPass === null) {
        return;
    }


    if (
        String(oldPass) !==
        String(currentUser.pass)
    ) {

        alert(
            "Incorrect current password."
        );

        return;

    }


    const newPass =
        prompt(
            "Enter your new password:"
        );


    if (newPass === null) {
        return;
    }


    if (
        String(newPass).trim() === ""
    ) {

        alert(
            "Enter a new password."
        );

        return;

    }


    const confirmPass =
        prompt(
            "Confirm your new password:"
        );


    if (confirmPass === null) {
        return;
    }


    if (
        String(newPass) !==
        String(confirmPass)
    ) {

        alert(
            "Passwords do not match."
        );

        return;

    }


    currentUser.pass =
        String(newPass);


    save();


    alert(
        "Login password changed successfully."
    );

}


/* ==================== ADD MONEY ==================== */

function deposit() {

    if (!currentUser) {

        alert(
            "Please login first."
        );

        return;

    }


    const sender =
        document
            .getElementById("sender")
            .value.trim();


    const amount =
        Number(
            document
                .getElementById("depAmount")
                .value
        );


    const reference =
        document
            .getElementById("reference")
            .value.trim();


    if (!sender) {

        alert(
            "Enter sender name."
        );

        return;

    }


    if (!amount || amount <= 0) {

        alert(
            "Enter a valid amount."
        );

        return;

    }


    if (!reference) {

        alert(
            "Enter payment reference."
        );

        return;

    }


    if (!requirePin()) {

        alert(
            "Wrong PIN or transaction cancelled."
        );

        return;

    }


    currentUser.balance =
        Number(currentUser.balance || 0) +
        amount;


    const tx = {

        type: "Deposit",

        amount: amount,

        sender: sender,

        reference: reference,

        date: new Date().toLocaleString(),

        status: "Successful"

    };


    currentUser.tx.unshift(tx);


    save();


    document.getElementById(
        "sender"
    ).value = "";

    document.getElementById(
        "depAmount"
    ).value = "";

    document.getElementById(
        "reference"
    ).value = "";


    updateUI();


    alert(
        "Money added successfully!"
    );


    currentReceipt = tx;


    show("history");

    renderReceipt(tx);

}


/* ==================== SEND MONEY ==================== */

function sendMoney() {

    if (!currentUser) {

        alert(
            "Please login first."
        );

        return;

    }


    const bank =
        document
            .getElementById("bankSelect")
            .value;


    const toPhone =
        document
            .getElementById("toPhone")
            .value.trim();


    const amount =
        Number(
            document
                .getElementById("amount")
                .value
        );


    if (!bank) {

        alert(
            "Select a bank."
        );

        return;

    }


    if (!toPhone) {

        alert(
            "Enter receiver account number."
        );

        return;

    }


    if (!amount || amount <= 0) {

        alert(
            "Enter a valid amount."
        );

        return;

    }


    if (
        amount >
        Number(currentUser.balance)
    ) {

        alert(
            "Insufficient balance."
        );

        return;

    }


    if (!requirePin()) {

        alert(
            "Wrong PIN or transaction cancelled."
        );

        return;

    }


    let users =
        getUsers();


    const receiver =
        users.find(function(user) {

            return (
                String(user.phone).trim() ===
                String(toPhone).trim()
            );

        });


    if (!receiver) {

        alert(
            "Receiver account was not found. The receiver must first create an ARH Wallet account."
        );

        return;

    }


    if (
        String(receiver.phone) ===
        String(currentUser.phone)
    ) {

        alert(
            "You cannot send money to yourself."
        );

        return;

    }


    currentUser.balance =
        Number(currentUser.balance) -
        amount;


    receiver.balance =
        Number(receiver.balance || 0) +
        amount;


    const now =
        new Date().toLocaleString();


    const senderTx = {

        type: "Send Money",

        amount: amount,

        bank: bank,

        receiver: receiver.phone,

        date: now,

        status: "Successful"

    };


    const receiverTx = {

        type: "Received Money",

        amount: amount,

        sender: currentUser.phone,

        bank: bank,

        date: now,

        status: "Successful"

    };


    currentUser.tx.unshift(
        senderTx
    );


    if (!Array.isArray(receiver.tx)) {

        receiver.tx = [];

    }


    receiver.tx.unshift(
        receiverTx
    );


    users =
        users.map(function(user) {

            if (
                String(user.phone) ===
                String(currentUser.phone)
            ) {

                return currentUser;

            }


            if (
                String(user.phone) ===
                String(receiver.phone)
            ) {

                return receiver;

            }


            return user;

        });


    localStorage.setItem(
        "users",
        JSON.stringify(users)
    );


    localStorage.setItem(
        "login",
        currentUser.phone
    );


    document.getElementById(
        "toPhone"
    ).value = "";

    document.getElementById(
        "amount"
    ).value = "";


    updateUI();


    currentReceipt =
        senderTx;


    alert(
        "Money sent successfully!"
    );


    show("history");

    renderReceipt(senderTx);

}


/* ==================== BUY AIRTIME ==================== */

function buyAirtime() {

    if (!currentUser) {

        alert(
            "Please login first."
        );

        return;

    }


    const network =
        document
            .getElementById("network")
            .value;


    const phone =
        document
            .getElementById("airtimePhone")
            .value.trim();


    const amount =
        Number(
            document
                .getElementById("airtimeAmount")
                .value
        );


    if (!network) {

        alert(
            "Select a network."
        );

        return;

    }


    if (!phone) {

        alert(
            "Enter phone number."
        );

        return;

    }


    if (!amount || amount <= 0) {

        alert(
            "Enter a valid amount."
        );

        return;

    }


    if (
        amount >
        Number(currentUser.balance)
    ) {

        alert(
            "Insufficient balance."
        );

        return;

    }


    if (!requirePin()) {

        alert(
            "Wrong PIN or transaction cancelled."
        );

        return;

    }


    currentUser.balance =
        Number(currentUser.balance) -
        amount;


    const tx = {

        type: "Airtime",

        network: network,

        phone: phone,

        amount: amount,

        date: new Date().toLocaleString(),

        status: "Successful"

    };


    currentUser.tx.unshift(tx);


    save();


    document.getElementById(
        "network"
    ).value = "";

    document.getElementById(
        "airtimePhone"
    ).value = "";

    document.getElementById(
        "airtimeAmount"
    ).value = "";


    updateUI();


    alert(
        "Airtime recharge successful!"
    );


    currentReceipt = tx;


    show("history");

    renderReceipt(tx);

}


/* ==================== ELECTRICITY / TV ==================== */

function payBill() {

    if (!currentUser) {

        alert(
            "Please login first."
        );

        return;

    }


    const billType =
        document
            .getElementById("billType")
            .value;


    const meter =
        document
            .getElementById("meter")
            .value.trim();


    const amount =
        Number(
            document
                .getElementById("billAmount")
                .value
        );


    if (!billType) {

        alert(
            "Select a service."
        );

        return;

    }


    if (!meter) {

        alert(
            "Enter meter or smart card number."
        );

        return;

    }


    if (!amount || amount <= 0) {

        alert(
            "Enter a valid amount."
        );

        return;

    }


    if (
        amount >
        Number(currentUser.balance)
    ) {

        alert(
            "Insufficient balance."
        );

        return;

    }


    if (!requirePin()) {

        alert(
            "Wrong PIN or transaction cancelled."
        );

        return;

    }


    currentUser.balance =
        Number(currentUser.balance) -
        amount;


    const tx = {

        type: billType,

        account: meter,

        amount: amount,

        date: new Date().toLocaleString(),

        status: "Successful"

    };


    currentUser.tx.unshift(tx);


    save();


    document.getElementById(
        "billType"
    ).value = "";

    document.getElementById(
        "meter"
    ).value = "";

    document.getElementById(
        "billAmount"
    ).value = "";


    updateUI();


    alert(
        billType +
        " payment successful!"
    );


    currentReceipt = tx;


    show("history");

    renderReceipt(tx);

}


/* ==================== HISTORY ==================== */

function renderHistory() {

    txList.innerHTML = "";


    if (
        !currentUser ||
        !Array.isArray(currentUser.tx)
    ) {

        txList.innerHTML =
            "<p>No transactions yet.</p>";

        return;

    }


    if (currentUser.tx.length === 0) {

        txList.innerHTML =
            "<p>No transactions yet.</p>";

        return;

    }


    currentUser.tx.forEach(
        function(tx) {

            const div =
                document.createElement("div");


            div.className = "tx";


            div.innerHTML =

                "<strong>" +
                tx.type +
                "</strong>" +

                "<br>Amount: ₦" +
                Number(tx.amount || 0)
                    .toFixed(2) +

                "<br>Status: " +
                (tx.status || "Successful") +

                "<br>" +
                tx.date;


            div.onclick =
                function() {

                    currentReceipt =
                        tx;

                    renderReceipt(tx);

                };


            txList.appendChild(div);

        }
    );

}


/* ==================== RECEIPT ==================== */

function renderReceipt(tx) {

    if (!tx) {
        return;
    }


    let text =
        "========== ARH WALLET ==========\n";


    text +=
        "Transaction Receipt\n";


    text +=
        "--------------------------------\n";


    text +=
        "Transaction: " +
        (tx.type || "") +
        "\n";


    text +=
        "Amount: ₦" +
        Number(tx.amount || 0)
            .toFixed(2) +
        "\n";


    if (tx.bank) {

        text +=
            "Bank: " +
            tx.bank +
            "\n";

    }


    if (tx.receiver) {

        text +=
            "Receiver: " +
            tx.receiver +
            "\n";

    }


    if (tx.sender) {

        text +=
            "Sender: " +
            tx.sender +
            "\n";

    }


    if (tx.network) {

        text +=
            "Network: " +
            tx.network +
            "\n";

    }


    if (tx.phone) {

        text +=
            "Phone: " +
            tx.phone +
            "\n";

    }


    if (tx.account) {

        text +=
            "Account/Meter: " +
            tx.account +
            "\n";

    }


    if (tx.reference) {

        text +=
            "Reference: " +
            tx.reference +
            "\n";

    }


    text +=
        "Status: " +
        (tx.status || "Successful") +
        "\n";


    text +=
        "Date: " +
        (tx.date || "") +
        "\n";


    text +=
        "--------------------------------\n";


    text +=
        "ARH Wallet\n";


    text +=
        "Thank you for using ARH Wallet.";


    receiptText.innerText =
        text;


    receiptArea.classList.remove(
        "hidden"
    );

}


/* ==================== DOWNLOAD RECEIPT ==================== */

function downloadReceipt() {

    if (!currentReceipt) {

        alert(
            "Select a transaction first."
        );

        return;

    }


    const content =
        receiptText.innerText;


    const blob =
        new Blob(
            [content],
            {
                type: "text/plain"
            }
        );


    const url =
        URL.createObjectURL(blob);


    const a =
        document.createElement("a");


    a.href = url;


    a.download =
        "ARH-Wallet-Receipt.txt";


    document.body.appendChild(a);


    a.click();


    document.body.removeChild(a);


    URL.revokeObjectURL(url);

}


/* ==================== LOGOUT ==================== */

function logout() {

    const confirmLogout =
        confirm(
            "Are you sure you want to logout?"
        );


    if (!confirmLogout) {
        return;
    }


    localStorage.removeItem(
        "login"
    );


    currentUser = null;


    wallet.classList.add(
        "hidden"
    );


    auth.classList.remove(
        "hidden"
    );


    mode = "login";


    authTitle.innerText =
        "Login";


    switchText.innerText =
        "Don't have an account? Sign Up";


    nameInput.style.display =
        "none";


    nameInput.value = "";

    phoneInput.value = "";

    passwordInput.value = "";


    closeSettings();

}


/* ==================== AUTOMATIC LOGIN ==================== */

window.onload = function() {

    const savedPhone =
        localStorage.getItem("login");


    if (!savedPhone) {

        return;

    }


    const users =
        getUsers();


    const savedUser =
        users.find(function(user) {

            return (
                String(user.phone).trim() ===
                String(savedPhone).trim()
            );

        });


    if (savedUser) {

        currentUser =
            savedUser;


        currentUser.balance =
            Number(
                currentUser.balance || 0
            );


        currentUser.tx =
            Array.isArray(currentUser.tx)
                ? currentUser.tx
                : [];


        if (
            typeof currentUser.pin ===
            "undefined"
        ) {

            currentUser.pin = null;

        }


        openWallet();

    } else {

        localStorage.removeItem(
            "login"
        );

    }

};