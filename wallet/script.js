// ======================================================
// ARH WALLET - FIREBASE VERSION
// ======================================================

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updatePassword,
    reauthenticateWithCredential,
    EmailAuthProvider
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

import {
    doc,
    setDoc,
    getDoc,
    updateDoc,
    collection,
    addDoc,
    query,
    where,
    getDocs,
    orderBy,
    serverTimestamp,
    runTransaction
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

// Firebase objects created in index.html
const firebaseAuth = window.firebaseAuth;
const db = window.firebaseDB;


// ======================================================
// ELEMENTS
// ======================================================

const auth = document.getElementById("auth");
const wallet = document.getElementById("wallet");
const authTitle = document.getElementById("authTitle");
const switchText = document.getElementById("switchText");
const authBtn = document.getElementById("authBtn");

const nameInput = document.getElementById("nameInput");
const emailInput = document.getElementById("emailInput");
const phoneInput = document.getElementById("phoneInput");
const passwordInput = document.getElementById("passwordInput");

const topProfile = document.getElementById("topProfile");
const balanceEl = document.getElementById("balance");
const txList = document.getElementById("txList");
const profileInfo = document.getElementById("profileInfo");

const receiptArea = document.getElementById("receiptArea");
const receiptText = document.getElementById("receiptText");

const settingsMenu = document.getElementById("settingsMenu");


// ======================================================
// VARIABLES
// ======================================================

let mode = "signup";
let currentUser = null;
let currentReceipt = null;
let balanceVisible = true;


// ======================================================
// CHECK FIREBASE
// ======================================================

if (!firebaseAuth || !db) {
    console.error("Firebase was not initialized correctly.");
    alert("Firebase connection error. Please check your Firebase setup.");
}


// ======================================================
// NORMALIZE PHONE NUMBER
// ======================================================

function normalizePhone(phone) {
    return phone.replace(/\s+/g, "").trim();
}


// ======================================================
// SWITCH SIGN UP / LOGIN
// ======================================================

switchText.onclick = function () {

    if (mode === "signup") {

        mode = "login";

        authTitle.innerText = "Login";

        nameInput.style.display = "none";

        if (emailInput) {
            emailInput.style.display = "none";
        }

        switchText.innerText = "Don't have an account? Sign Up";

        authBtn.innerText = "Login";

    } else {

        mode = "signup";

        authTitle.innerText = "Create Account";

        nameInput.style.display = "block";

        if (emailInput) {
            emailInput.style.display = "block";
        }

        switchText.innerText = "Already have an account? Login";

        authBtn.innerText = "Sign Up";
    }
};


// ======================================================
// AUTH BUTTON
// ======================================================

authBtn.onclick = async function () {

    if (!firebaseAuth || !db) {
        alert("Firebase is not connected.");
        return;
    }

    if (mode === "signup") {
        await signUpUser();
    } else {
        await loginUser();
    }
};


// ======================================================
// SIGN UP
// ======================================================

async function signUpUser() {

    const name = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const phone = normalizePhone(phoneInput.value);
    const password = passwordInput.value;

    if (!name || !email || !phone || !password) {
        alert("Please fill in all fields.");
        return;
    }

    if (password.length < 6) {
        alert("Password must be at least 6 characters.");
        return;
    }

    try {

        // Check whether phone already exists
        const phoneQuery = query(
            collection(db, "users"),
            where("phone", "==", phone)
        );

        const phoneSnapshot = await getDocs(phoneQuery);

        if (!phoneSnapshot.empty) {
            alert("This phone number is already registered.");
            return;
        }


        // Create Firebase Authentication account
        const userCredential =
            await createUserWithEmailAndPassword(
                firebaseAuth,
                email,
                password
            );

        const user = userCredential.user;


        // Create Firestore user profile
        const userData = {

            uid: user.uid,

            name: name,

            email: email,

            phone: phone,

            balance: 2500,

            pin: null,

            createdAt: serverTimestamp()
        };


        await setDoc(
            doc(db, "users", user.uid),
            userData
        );


        alert("Account created successfully!");

        nameInput.value = "";
        emailInput.value = "";
        phoneInput.value = "";
        passwordInput.value = "";

        currentUser = {
            uid: user.uid,
            ...userData
        };

        openWallet();

    } catch (error) {

        console.error(error);

        if (error.code === "auth/email-already-in-use") {

            alert("This email address is already registered.");

        } else if (error.code === "auth/invalid-email") {

            alert("Please enter a valid email address.");

        } else if (error.code === "auth/weak-password") {

            alert("Password is too weak. Use at least 6 characters.");

        } else {

            alert("Sign up failed: " + error.message);
        }
    }
}


// ======================================================
// LOGIN
// ======================================================

async function loginUser() {

    const loginValue = phoneInput.value.trim();
    const password = passwordInput.value;

    if (!loginValue || !password) {
        alert("Please enter your Email/Phone Number and Password.");
        return;
    }

    try {

        let email = loginValue.toLowerCase();


        // If user entered a phone number,
        // find the corresponding email in Firestore.

        if (!loginValue.includes("@")) {

            const phone = normalizePhone(loginValue);

            const phoneQuery = query(
                collection(db, "users"),
                where("phone", "==", phone)
            );

            const phoneSnapshot = await getDocs(phoneQuery);

            if (phoneSnapshot.empty) {
                alert("No account was found with this phone number.");
                return;
            }

            const userData = phoneSnapshot.docs[0].data();

            email = userData.email;
        }


        // Login using Firebase Authentication
        const userCredential =
            await signInWithEmailAndPassword(
                firebaseAuth,
                email,
                password
            );

        const user = userCredential.user;


        // Get wallet information
        const userDoc =
            await getDoc(doc(db, "users", user.uid));

        if (!userDoc.exists()) {

            alert("Your wallet profile could not be found.");
            await signOut(firebaseAuth);
            return;
        }


        currentUser = {

            uid: user.uid,

            ...userDoc.data()
        };


        openWallet();

    } catch (error) {

        console.error(error);

        if (
            error.code === "auth/invalid-credential" ||
            error.code === "auth/wrong-password" ||
            error.code === "auth/user-not-found"
        ) {

            alert("Incorrect Email/Phone Number or Password.");

        } else {

            alert("Login failed: " + error.message);
        }
    }
}


// ======================================================
// OPEN WALLET
// ======================================================

function openWallet() {

    auth.style.display = "none";

    wallet.style.display = "block";

    updateUI();

    show("home");
}


// ======================================================
// UPDATE WALLET UI
// ======================================================

function updateUI() {

    if (!currentUser) return;


    topProfile.innerText =
        currentUser.name || "User";


    if (balanceVisible) {

        balanceEl.innerText =
            "₦" +
            Number(currentUser.balance || 0)
                .toFixed(2);

    } else {

        balanceEl.innerText = "••••••";
    }


    if (profileInfo) {

        profileInfo.innerHTML = `
            <p><strong>Name:</strong> ${escapeHTML(currentUser.name || "")}</p>

            <p><strong>Email:</strong> ${escapeHTML(currentUser.email || "")}</p>

            <p><strong>Phone / Account Number:</strong>
            ${escapeHTML(currentUser.phone || "")}</p>

            <p><strong>Balance:</strong>
            ₦${Number(currentUser.balance || 0).toFixed(2)}</p>
        `;
    }
}


// ======================================================
// ESCAPE HTML
// ======================================================

function escapeHTML(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


// ======================================================
// BALANCE SHOW / HIDE
// ======================================================

function toggleBalance() {

    balanceVisible = !balanceVisible;

    updateUI();
}


// ======================================================
// SETTINGS
// ======================================================

function toggleSettings() {

    if (!settingsMenu) return;

    settingsMenu.style.display =
        settingsMenu.style.display === "block"
            ? "none"
            : "block";
}


function closeSettings() {

    if (settingsMenu) {
        settingsMenu.style.display = "none";
    }
}


// ======================================================
// PAGE NAVIGATION
// ======================================================

function show(page) {

    const sections = document.querySelectorAll(".page");

    sections.forEach(section => {
        section.style.display = "none";
    });


    const selected = document.getElementById(page);

    if (selected) {
        selected.style.display = "block";
    }


    if (page === "history") {
        renderHistory();
    }


    if (page === "profile") {
        updateUI();
    }


    closeSettings();
}


function backHome() {

    show("home");
}


// ======================================================
// TRANSACTION PIN
// ======================================================

async function requirePin() {

    if (!currentUser) return false;


    // First transaction
    if (!currentUser.pin) {

        const newPin = prompt(
            "Create your 4-digit transaction PIN:"
        );

        if (!newPin || !/^\d{4}$/.test(newPin)) {

            alert("PIN must contain exactly 4 digits.");

            return false;
        }


        await updateDoc(
            doc(db, "users", currentUser.uid),
            {
                pin: newPin
            }
        );


        currentUser.pin = newPin;

        alert("Transaction PIN created successfully.");

        return true;
    }


    // Existing PIN
    const enteredPin =
        prompt("Enter your transaction PIN:");


    if (enteredPin !== currentUser.pin) {

        alert("Incorrect transaction PIN.");

        return false;
    }


    return true;
}


// ======================================================
// CHANGE TRANSACTION PIN
// ======================================================

async function changeTransactionPin() {

    if (!currentUser) return;


    const oldPin =
        prompt("Enter your current transaction PIN:");

    if (oldPin !== currentUser.pin) {

        alert("Incorrect current PIN.");

        return;
    }


    const newPin =
        prompt("Enter your new 4-digit PIN:");

    if (!newPin || !/^\d{4}$/.test(newPin)) {

        alert("PIN must contain exactly 4 digits.");

        return;
    }


    await updateDoc(
        doc(db, "users", currentUser.uid),
        {
            pin: newPin
        }
    );


    currentUser.pin = newPin;

    alert("Transaction PIN changed successfully.");
}


// ======================================================
// CHANGE LOGIN PASSWORD
// ======================================================

async function changeLoginPassword() {

    if (!currentUser) return;


    const oldPassword =
        prompt("Enter your current password:");

    if (!oldPassword) return;


    const newPassword =
        prompt("Enter your new password:");

    if (!newPassword || newPassword.length < 6) {

        alert("New password must be at least 6 characters.");

        return;
    }


    try {

        const credential =
            EmailAuthProvider.credential(
                currentUser.email,
                oldPassword
            );


        await reauthenticateWithCredential(
            firebaseAuth.currentUser,
            credential
        );


        await updatePassword(
            firebaseAuth.currentUser,
            newPassword
        );


        alert("Login password changed successfully.");

    } catch (error) {

        console.error(error);

        alert(
            "Password change failed: " +
            error.message
        );
    }
}


// ======================================================
// ADD MONEY
// ======================================================

async function deposit() {

    if (!currentUser) return;


    const sender =
        document.getElementById("depositSender")?.value.trim();

    const amount =
        Number(
            document.getElementById("depositAmount")?.value
        );

    const reference =
        document.getElementById("depositReference")?.value.trim();


    if (!sender || !amount || amount <= 0) {

        alert("Please enter the sender and a valid amount.");

        return;
    }


    try {

        const newBalance =
            Number(currentUser.balance || 0) + amount;


        const transaction = {

            type: "Deposit",

            amount: amount,

            sender: sender,

            reference: reference || "N/A",

            status: "Successful",

            createdAt: serverTimestamp()
        };


        await updateDoc(
            doc(db, "users", currentUser.uid),
            {
                balance: newBalance
            }
        );


        await addDoc(
            collection(
                db,
                "users",
                currentUser.uid,
                "transactions"
            ),
            transaction
        );


        currentUser.balance = newBalance;

        updateUI();

        alert(
            "₦" +
            amount.toFixed(2) +
            " added successfully."
        );


        if (document.getElementById("depositSender")) {
            document.getElementById("depositSender").value = "";
        }

        if (document.getElementById("depositAmount")) {
            document.getElementById("depositAmount").value = "";
        }

        if (document.getElementById("depositReference")) {
            document.getElementById("depositReference").value = "";
        }

    } catch (error) {

        console.error(error);

        alert("Deposit failed: " + error.message);
    }
}


// ======================================================
// SEND MONEY
// ======================================================

async function sendMoney() {

    if (!currentUser) return;


    const allowed =
        await requirePin();

    if (!allowed) return;


    const receiverPhone =
        document.getElementById("receiverPhone")?.value.trim();

    const amount =
        Number(
            document.getElementById("sendAmount")?.value
        );


    if (!receiverPhone || !amount || amount <= 0) {

        alert("Enter the receiver phone number and amount.");

        return;
    }


    if (amount > Number(currentUser.balance || 0)) {

        alert("Insufficient balance.");

        return;
    }


    const phone =
        normalizePhone(receiverPhone);


    try {

        // Find receiver
        const receiverQuery =
            query(
                collection(db, "users"),
                where("phone", "==", phone)
            );


        const receiverSnapshot =
            await getDocs(receiverQuery);


        if (receiverSnapshot.empty) {

            alert("Receiver account was not found.");

            return;
        }


        const receiverDoc =
            receiverSnapshot.docs[0];


        const receiverId =
            receiverDoc.id;


        if (receiverId === currentUser.uid) {

            alert("You cannot send money to yourself.");

            return;
        }


        const senderRef =
            doc(db, "users", currentUser.uid);

        const receiverRef =
            doc(db, "users", receiverId);


        const senderTxRef =
            doc(
                collection(
                    db,
                    "users",
                    currentUser.uid,
                    "transactions"
                )
            );


        const receiverTxRef =
            doc(
                collection(
                    db,
                    "users",
                    receiverId,
                    "transactions"
                )
            );


        const senderSnapshot =
            await getDoc(senderRef);

        const receiverSnapshot2 =
            await getDoc(receiverRef);


        if (!senderSnapshot.exists() ||
            !receiverSnapshot2.exists()) {

            alert("Unable to complete transaction.");

            return;
        }


        const senderData =
            senderSnapshot.data();

        const receiverData =
            receiverSnapshot2.data();


        const senderBalance =
            Number(senderData.balance || 0);

        const receiverBalance =
            Number(receiverData.balance || 0);


        if (senderBalance < amount) {

            alert("Insufficient balance.");

            return;
        }


        const newSenderBalance =
            senderBalance - amount;

        const newReceiverBalance =
            receiverBalance + amount;


        const senderTransaction = {

            type: "Transfer",

            direction: "Sent",

            amount: amount,

            receiver:
                receiverData.name || "User",

            receiverPhone:
                receiverData.phone || phone,

            status: "Successful",

            createdAt: serverTimestamp()
        };


        const receiverTransaction = {

            type: "Transfer",

            direction: "Received",

            amount: amount,

            sender:
                currentUser.name || "User",

            senderPhone:
                currentUser.phone || "",

            status: "Successful",

            createdAt: serverTimestamp()
        };


        // Atomic Firestore transaction
        await runTransaction(
            db,
            async transaction => {

                transaction.update(
                    senderRef,
                    {
                        balance: newSenderBalance
                    }
                );


                transaction.update(
                    receiverRef,
                    {
                        balance: newReceiverBalance
                    }
                );


                transaction.set(
                    senderTxRef,
                    senderTransaction
                );


                transaction.set(
                    receiverTxRef,
                    receiverTransaction
                );
            }
        );


        currentUser.balance =
            newSenderBalance;


        updateUI();


        alert(
            "₦" +
            amount.toFixed(2) +
            " sent successfully to " +
            (receiverData.name || "user") +
            "."
        );


        if (document.getElementById("receiverPhone")) {
            document.getElementById("receiverPhone").value = "";
        }

        if (document.getElementById("sendAmount")) {
            document.getElementById("sendAmount").value = "";
        }


    } catch (error) {

        console.error(error);

        alert(
            "Transfer failed: " +
            error.message
        );
    }
}


// ======================================================
// BUY AIRTIME
// ======================================================

async function buyAirtime() {

    if (!currentUser) return;


    const allowed =
        await requirePin();

    if (!allowed) return;


    const network =
        document.getElementById("network")?.value;

    const phone =
        document.getElementById("airtimePhone")?.value.trim();

    const amount =
        Number(
            document.getElementById("airtimeAmount")?.value
        );


    if (!network || !phone || !amount || amount <= 0) {

        alert("Please complete all airtime fields.");

        return;
    }


    if (amount > Number(currentUser.balance || 0)) {

        alert("Insufficient balance.");

        return;
    }


    try {

        const newBalance =
            Number(currentUser.balance) - amount;


        await updateDoc(
            doc(db, "users", currentUser.uid),
            {
                balance: newBalance
            }
        );


        await addDoc(
            collection(
                db,
                "users",
                currentUser.uid,
                "transactions"
            ),
            {
                type: "Airtime",

                network: network,

                phone: phone,

                amount: amount,

                status: "Successful",

                createdAt: serverTimestamp()
            }
        );


        currentUser.balance =
            newBalance;


        updateUI();


        alert(
            "Airtime purchase successful."
        );

    } catch (error) {

        console.error(error);

        alert(
            "Airtime purchase failed: " +
            error.message
        );
    }
}


// ======================================================
// PAY ELECTRICITY / TV BILL
// ======================================================

async function payBill() {

    if (!currentUser) return;


    const allowed =
        await requirePin();

    if (!allowed) return;


    const service =
        document.getElementById("billService")?.value;

    const customer =
        document.getElementById("customerNumber")?.value.trim();

    const amount =
        Number(
            document.getElementById("billAmount")?.value
        );


    if (!service || !customer || !amount || amount <= 0) {

        alert("Please complete all bill fields.");

        return;
    }


    if (amount > Number(currentUser.balance || 0)) {

        alert("Insufficient balance.");

        return;
    }


    try {

        const newBalance =
            Number(currentUser.balance) - amount;


        await updateDoc(
            doc(db, "users", currentUser.uid),
            {
                balance: newBalance
            }
        );


        await addDoc(
            collection(
                db,
                "users",
                currentUser.uid,
                "transactions"
            ),
            {

                type: service,

                customer: customer,

                amount: amount,

                status: "Successful",

                createdAt: serverTimestamp()
            }
        );


        currentUser.balance =
            newBalance;


        updateUI();


        alert(
            "Payment successful."
        );

    } catch (error) {

        console.error(error);

        alert(
            "Payment failed: " +
            error.message
        );
    }
}


// ======================================================
// TRANSACTION HISTORY
// ======================================================

async function renderHistory() {

    if (!currentUser || !txList) return;


    txList.innerHTML =
        "<p>Loading transactions...</p>";


    try {

        const transactionsQuery =
            query(
                collection(
                    db,
                    "users",
                    currentUser.uid,
                    "transactions"
                ),
                orderBy("createdAt", "desc")
            );


        const snapshot =
            await getDocs(transactionsQuery);


        txList.innerHTML = "";


        if (snapshot.empty) {

            txList.innerHTML =
                "<p>No transactions yet.</p>";

            return;
        }


        snapshot.forEach(docSnapshot => {

            const tx =
                docSnapshot.data();


            const item =
                document.createElement("div");


            item.className =
                "transaction-item";


            let date = "";

            if (tx.createdAt) {

                if (typeof tx.createdAt.toDate === "function") {

                    date =
                        tx.createdAt.toDate().toLocaleString();

                } else {

                    date =
                        new Date().toLocaleString();
                }
            }


            item.innerHTML = `

                <strong>
                    ${escapeHTML(tx.type || "Transaction")}
                </strong>

                <br>

                Amount:
                ₦${Number(tx.amount || 0).toFixed(2)}

                <br>

                Status:
                ${escapeHTML(tx.status || "Pending")}

                <br>

                ${date ? `Date: ${date}` : ""}

            `;


            txList.appendChild(item);
        });


    } catch (error) {

        console.error(error);

        txList.innerHTML =
            "<p>Unable to load transaction history.</p>";
    }
}


// ======================================================
// RECEIPT
// ======================================================

function renderReceipt(transaction) {

    currentReceipt = transaction;


    if (!receiptArea || !receiptText) return;


    receiptArea.style.display =
        "block";


    receiptText.innerText = `

ARH WALLET
------------------------

Transaction: ${transaction.type || "Transaction"}

Amount: ₦${Number(transaction.amount || 0).toFixed(2)}

Status: ${transaction.status || "Successful"}

Name: ${currentUser?.name || ""}

Account: ${currentUser?.phone || ""}

Date: ${new Date().toLocaleString()}

------------------------
Thank you for using ARH Wallet.
`;
}


// ======================================================
// DOWNLOAD RECEIPT
// ======================================================

function downloadReceipt() {

    if (!currentReceipt) {

        alert("No receipt available.");

        return;
    }


    const text =
        receiptText?.innerText || "";


    const blob =
        new Blob(
            [text],
            {
                type: "text/plain"
            }
        );


    const url =
        URL.createObjectURL(blob);


    const link =
        document.createElement("a");


    link.href = url;

    link.download =
        "ARH-Wallet-Receipt.txt";


    link.click();


    URL.revokeObjectURL(url);
}


// ======================================================
// LOGOUT
// ======================================================

async function logout() {

    try {

        await signOut(firebaseAuth);

        currentUser = null;

        wallet.style.display = "none";

        auth.style.display = "block";

        mode = "login";

        authTitle.innerText = "Login";

        nameInput.style.display = "none";

        if (emailInput) {
            emailInput.style.display = "none";
        }

        switchText.innerText =
            "Don't have an account? Sign Up";

        authBtn.innerText = "Login";

        phoneInput.value = "";

        passwordInput.value = "";


    } catch (error) {

        console.error(error);

        alert(
            "Logout failed: " +
            error.message
        );
    }
}


// ======================================================
// FIREBASE AUTO LOGIN
// ======================================================

onAuthStateChanged(
    firebaseAuth,
    async user => {

        if (!user) {

            currentUser = null;

            wallet.style.display = "none";

            auth.style.display = "block";

            return;
        }


        try {

            const userDoc =
                await getDoc(
                    doc(db, "users", user.uid)
                );


            if (!userDoc.exists()) {

                await signOut(firebaseAuth);

                return;
            }


            currentUser = {

                uid: user.uid,

                ...userDoc.data()
            };


            openWallet();


        } catch (error) {

            console.error(
                "Could not restore wallet:",
                error
            );
        }
    }
);


// ======================================================
// MAKE FUNCTIONS AVAILABLE TO YOUR HTML onclick=""
// ======================================================

window.toggleBalance = toggleBalance;

window.toggleSettings = toggleSettings;

window.closeSettings = closeSettings;

window.show = show;

window.backHome = backHome;

window.changeTransactionPin =
    changeTransactionPin;

window.changeLoginPassword =
    changeLoginPassword;

window.deposit = deposit;

window.sendMoney = sendMoney;

window.buyAirtime = buyAirtime;

window.payBill = payBill;

window.renderHistory = renderHistory;

window.renderReceipt = renderReceipt;

window.downloadReceipt = downloadReceipt;

window.logout = logout;
