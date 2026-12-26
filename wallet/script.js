/* =====================================================
   ARH WALLET - FIREBASE JAVASCRIPT
   ===================================================== */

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


/* =====================================================
   FIREBASE
   ===================================================== */

const authService = window.firebaseAuth;
const db = window.firebaseDB;


/* =====================================================
   ELEMENTS
   ===================================================== */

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


/* =====================================================
   VARIABLES
   ===================================================== */

let mode = "signup";
let currentUser = null;
let currentReceipt = null;
let balanceVisible = true;


/* =====================================================
   CHECK FIREBASE
   ===================================================== */

if (!authService || !db) {
    console.error("Firebase is not connected.");
}


/* =====================================================
   PHONE NORMALIZATION
   ===================================================== */

function normalizePhone(phone) {
    return String(phone || "")
        .replace(/\s+/g, "")
        .trim();
}


/* =====================================================
   ESCAPE HTML
   ===================================================== */

function escapeHTML(value) {

    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/* =====================================================
   SIGN UP / LOGIN SWITCH
   ===================================================== */

switchText.onclick = function () {

    if (mode === "signup") {

        mode = "login";

        authTitle.innerText = "Login";

        nameInput.style.display = "none";

        if (emailInput) {
            emailInput.style.display = "none";
        }

        phoneInput.placeholder = "Email / Phone Number";

        authBtn.innerText = "Login";

        switchText.innerText =
            "Don't have an account? Sign Up";

    } else {

        mode = "signup";

        authTitle.innerText = "Sign Up";

        nameInput.style.display = "block";

        if (emailInput) {
            emailInput.style.display = "block";
        }

        phoneInput.placeholder = "Phone Number";

        authBtn.innerText = "Continue";

        switchText.innerText =
            "Already have account? Login";
    }
};


/* =====================================================
   AUTH BUTTON
   ===================================================== */

authBtn.onclick = async function () {

    if (!authService || !db) {

        alert("Firebase is not connected.");

        return;
    }

    if (mode === "signup") {

        await signUpUser();

    } else {

        await loginUser();
    }
};


/* =====================================================
   SIGN UP
   ===================================================== */

async function signUpUser() {

    const name =
        nameInput.value.trim();

    const email =
        emailInput.value.trim().toLowerCase();

    const phone =
        normalizePhone(phoneInput.value);

    const password =
        passwordInput.value;


    if (!name || !email || !phone || !password) {

        alert("Please fill in all fields.");

        return;
    }


    if (password.length < 6) {

        alert("Password must be at least 6 characters.");

        return;
    }


    try {

        /* Check phone number */
        const phoneQuery = query(
            collection(db, "users"),
            where("phone", "==", phone)
        );

        const phoneResult =
            await getDocs(phoneQuery);


        if (!phoneResult.empty) {

            alert(
                "This phone number is already registered."
            );

            return;
        }


        /* Create Firebase Authentication account */
        const userCredential =
            await createUserWithEmailAndPassword(
                authService,
                email,
                password
            );


        const user =
            userCredential.user;


        /* User information */
        const userData = {

            uid: user.uid,

            name: name,

            email: email,

            phone: phone,

            balance: 2500,

            pin: null,

            createdAt: serverTimestamp()
        };


        /* Save user in Firestore */
        await setDoc(
            doc(db, "users", user.uid),
            userData
        );
        /* Save phone lookup */
await setDoc(
    doc(db, "phoneLookup", phone),
    {
        uid: user.uid,
        email: email
    }
);

        currentUser = {

            uid: user.uid,

            ...userData
        };


        nameInput.value = "";
        emailInput.value = "";
        phoneInput.value = "";
        passwordInput.value = "";


        alert(
            "Account created successfully!"
        );


        openWallet();


    } catch (error) {

        console.error(
            "Sign up error:",
            error
        );


        if (
            error.code ===
            "auth/email-already-in-use"
        ) {

            alert(
                "This email address is already registered."
            );

        } else if (
            error.code ===
            "auth/invalid-email"
        ) {

            alert(
                "Please enter a valid email address."
            );

        } else if (
            error.code ===
            "auth/weak-password"
        ) {

            alert(
                "Password must contain at least 6 characters."
            );

        } else {

            alert(
                "Sign up failed: " +
                error.message
            );
        }
    }
}


/* =====================================================
   LOGIN
   ===================================================== */

async function loginUser() {

    const loginValue =
        phoneInput.value.trim();

    const password =
        passwordInput.value;


    if (!loginValue || !password) {

        alert(
            "Please enter your Email/Phone Number and Password."
        );

        return;
    }


    try {

        let email = loginValue.toLowerCase();


        /*
           If the user entered a phone number,
           search Firestore for the email.
        */

        if (!loginValue.includes("@")) {

            const phone =
                normalizePhone(loginValue);


            const phoneQuery = query(
                collection(db, "users"),
                where("phone", "==", phone)
            );


            const phoneResult =
                await getDocs(phoneQuery);


            if (phoneResult.empty) {

                alert(
                    "No account was found with this phone number."
                );

                return;
            }


            const userData =
                phoneResult.docs[0].data();


            email = userData.email;
        }


        /* Login with Firebase */
        const userCredential =
            await signInWithEmailAndPassword(
                authService,
                email,
                password
            );


        const user =
            userCredential.user;


        /* Get Firestore profile */
        const userDoc =
            await getDoc(
                doc(db, "users", user.uid)
            );


        if (!userDoc.exists()) {

            alert(
                "Wallet profile not found."
            );

            await signOut(authService);

            return;
        }


        currentUser = {

            uid: user.uid,

            ...userDoc.data()
        };


        openWallet();


    } catch (error) {

        console.error(
            "Login error:",
            error
        );


        if (
            error.code ===
            "auth/invalid-credential" ||
            error.code ===
            "auth/wrong-password" ||
            error.code ===
            "auth/user-not-found"
        ) {

            alert(
                "Incorrect Email/Phone Number or Password."
            );

        } else {

            alert(
                "Login failed: " +
                error.message
            );
        }
    }
}


/* =====================================================
   OPEN WALLET
   ===================================================== */

function openWallet() {

    auth.style.display = "none";

    // Remove the hidden class from the wallet
    wallet.classList.remove("hidden");

    // Show the wallet
    wallet.style.display = "block";

    updateUI();

    show("home");
}

/* =====================================================
   UPDATE UI
   ===================================================== */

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

        balanceEl.innerText =
            "••••••";
    }


    profileInfo.innerHTML = `

        <p>
            <strong>Name:</strong>
            ${escapeHTML(currentUser.name)}
        </p>

        <p>
            <strong>Email:</strong>
            ${escapeHTML(currentUser.email)}
        </p>

        <p>
            <strong>Phone / Account Number:</strong>
            ${escapeHTML(currentUser.phone)}
        </p>

        <p>
            <strong>Balance:</strong>
            ₦${Number(currentUser.balance || 0).toFixed(2)}
        </p>
    `;
}


/* =====================================================
   BALANCE SHOW / HIDE
   ===================================================== */

function toggleBalance() {

    balanceVisible =
        !balanceVisible;

    updateUI();
}


/* =====================================================
   SETTINGS
   ===================================================== */

function toggleSettings() {

    if (!settingsMenu) return;


    if (
        settingsMenu.style.display ===
        "block"
    ) {

        settingsMenu.style.display =
            "none";

    } else {

        settingsMenu.style.display =
            "block";
    }
}


function closeSettings() {

    if (settingsMenu) {

        settingsMenu.style.display =
            "none";
    }
}


/* =====================================================
   PAGE NAVIGATION
   ===================================================== */
function show(page) {

    const pages = document.querySelectorAll("#wallet > .card");

    // Hide all wallet pages
    pages.forEach(section => {
        section.classList.add("hidden");
        section.style.display = "none";
    });

    // HOME
    if (page === "home") {

        // Show Balance card
        if (pages[0]) {
            pages[0].classList.remove("hidden");
            pages[0].style.display = "block";
        }

        // Show Main Menu card
        if (pages[1]) {
            pages[1].classList.remove("hidden");
            pages[1].style.display = "block";
        }

        closeSettings();
        return;
    }

    // Show selected page
    const selected = document.getElementById(page);

    if (selected) {
        selected.classList.remove("hidden");
        selected.style.display = "block";
    }

    // Transaction history
    if (page === "history") {
        renderHistory();
    }

    // Profile
    if (page === "profile") {
        updateUI();
    }

    closeSettings();
}

function backHome() {

    show("home");
}


/* =====================================================
   TRANSACTION PIN
   ===================================================== */

async function requirePin() {

    if (!currentUser) {

        return false;
    }


    /*
       First transaction:
       create PIN.
    */

    if (!currentUser.pin) {

        const newPin =
            prompt(
                "Create your 4-digit transaction PIN:"
            );


        if (
            !newPin ||
            !/^\d{4}$/.test(newPin)
        ) {

            alert(
                "PIN must contain exactly 4 digits."
            );

            return false;
        }


        await updateDoc(
            doc(db, "users", currentUser.uid),
            {
                pin: newPin
            }
        );


        currentUser.pin =
            newPin;


        alert(
            "Transaction PIN created successfully."
        );


        return true;
    }


    const enteredPin =
        prompt(
            "Enter your transaction PIN:"
        );


    if (
        enteredPin !==
        currentUser.pin
    ) {

        alert(
            "Incorrect transaction PIN."
        );

        return false;
    }


    return true;
}


/* =====================================================
   CHANGE TRANSACTION PIN
   ===================================================== */

async function changeTransactionPin() {

    if (!currentUser) return;


    if (!currentUser.pin) {

        alert(
            "You have not created a transaction PIN yet."
        );

        return;
    }


    const oldPin =
        prompt(
            "Enter your current transaction PIN:"
        );


    if (
        oldPin !==
        currentUser.pin
    ) {

        alert(
            "Incorrect current PIN."
        );

        return;
    }


    const newPin =
        prompt(
            "Enter your new 4-digit PIN:"
        );


    if (
        !newPin ||
        !/^\d{4}$/.test(newPin)
    ) {

        alert(
            "PIN must contain exactly 4 digits."
        );

        return;
    }


    await updateDoc(
        doc(db, "users", currentUser.uid),
        {
            pin: newPin
        }
    );


    currentUser.pin =
        newPin;


    alert(
        "Transaction PIN changed successfully."
    );
}


/* =====================================================
   CHANGE LOGIN PASSWORD
   ===================================================== */

async function changeLoginPassword() {

    if (!currentUser) return;


    const oldPassword =
        prompt(
            "Enter your current password:"
        );


    if (!oldPassword) return;


    const newPassword =
        prompt(
            "Enter your new password:"
        );


    if (
        !newPassword ||
        newPassword.length < 6
    ) {

        alert(
            "New password must be at least 6 characters."
        );

        return;
    }


    try {

        const credential =
            EmailAuthProvider.credential(
                currentUser.email,
                oldPassword
            );


        await reauthenticateWithCredential(
            authService.currentUser,
            credential
        );


        await updatePassword(
            authService.currentUser,
            newPassword
        );


        alert(
            "Login password changed successfully."
        );


    } catch (error) {

        console.error(error);

        alert(
            "Password change failed: " +
            error.message
        );
    }
}


/* =====================================================
   ADD MONEY
   ===================================================== */

async function deposit() {

    if (!currentUser) return;


    const sender =
        document.getElementById(
            "sender"
        ).value.trim();


    const amount =
        Number(
            document.getElementById(
                "depAmount"
            ).value
        );


    const reference =
        document.getElementById(
            "reference"
        ).value.trim();


    if (
        !sender ||
        !amount ||
        amount <= 0
    ) {

        alert(
            "Please enter the sender name and a valid amount."
        );

        return;
    }


    try {

        const newBalance =
            Number(currentUser.balance || 0)
            + amount;


        await updateDoc(
            doc(db, "users", currentUser.uid),
            {
                balance: newBalance
            }
        );


        const transaction = {

            type: "Deposit",

            amount: amount,

            sender: sender,

            reference:
                reference || "N/A",

            status: "Successful",

            createdAt:
                serverTimestamp()
        };


        await addDoc(
            collection(
                db,
                "users",
                currentUser.uid,
                "transactions"
            ),
            transaction
        );


        currentUser.balance =
            newBalance;


        updateUI();


        renderReceipt({

            type: "Deposit",

            amount: amount,

            status: "Successful"
        });


        alert(
            "₦" +
            amount.toFixed(2) +
            " added successfully."
        );


        document.getElementById(
            "sender"
        ).value = "";


        document.getElementById(
            "depAmount"
        ).value = "";


        document.getElementById(
            "reference"
        ).value = "";


    } catch (error) {

        console.error(error);

        alert(
            "Add Money failed: " +
            error.message
        );
    }
}


/* =====================================================
   SEND MONEY
   ===================================================== */

async function sendMoney() {

    if (!currentUser) return;


    const allowed =
        await requirePin();


    if (!allowed) return;


    const receiverPhone =
        document.getElementById(
            "toPhone"
        ).value.trim();


    const amount =
        Number(
            document.getElementById(
                "amount"
            ).value
        );


    const bank =
        document.getElementById(
            "bankSelect"
        ).value;


    if (
        !receiverPhone ||
        !amount ||
        amount <= 0
    ) {

        alert(
            "Please enter the receiver account/phone number and amount."
        );

        return;
    }


    if (!bank) {

        alert(
            "Please select a bank."
        );

        return;
    }


    if (
        amount >
        Number(currentUser.balance || 0)
    ) {

        alert(
            "Insufficient balance."
        );

        return;
    }


    try {

        const phone =
            normalizePhone(
                receiverPhone
            );


        /*
           Find receiver by phone.
        */

        const receiverQuery =
            query(
                collection(db, "users"),
                where("phone", "==", phone)
            );


        const receiverResult =
            await getDocs(
                receiverQuery
            );


        if (receiverResult.empty) {

            alert(
                "Receiver account was not found."
            );

            return;
        }


        const receiverDoc =
            receiverResult.docs[0];


        const receiverId =
            receiverDoc.id;


        if (
            receiverId ===
            currentUser.uid
        ) {

            alert(
                "You cannot send money to yourself."
            );

            return;
        }


        const senderRef =
            doc(
                db,
                "users",
                currentUser.uid
            );


        const receiverRef =
            doc(
                db,
                "users",
                receiverId
            );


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
            await getDoc(
                senderRef
            );


        const receiverSnapshot =
            await getDoc(
                receiverRef
            );


        if (
            !senderSnapshot.exists() ||
            !receiverSnapshot.exists()
        ) {

            alert(
                "Unable to complete transaction."
            );

            return;
        }


        const senderData =
            senderSnapshot.data();


        const receiverData =
            receiverSnapshot.data();


        const senderBalance =
            Number(
                senderData.balance || 0
            );


        const receiverBalance =
            Number(
                receiverData.balance || 0
            );


        if (
            senderBalance <
            amount
        ) {

            alert(
                "Insufficient balance."
            );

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

            bank: bank,

            receiver:
                receiverData.name ||
                "User",

            receiverPhone:
                receiverData.phone ||
                phone,

            status: "Successful",

            createdAt:
                serverTimestamp()
        };


        const receiverTransaction = {

            type: "Transfer",

            direction: "Received",

            amount: amount,

            bank: bank,

            sender:
                currentUser.name ||
                "User",

            senderPhone:
                currentUser.phone ||
                "",

            status: "Successful",

            createdAt:
                serverTimestamp()
        };


        await runTransaction(
            db,
            async transaction => {

                transaction.update(
                    senderRef,
                    {
                        balance:
                            newSenderBalance
                    }
                );


                transaction.update(
                    receiverRef,
                    {
                        balance:
                            newReceiverBalance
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


        renderReceipt({

            type: "Transfer",

            amount: amount,

            status: "Successful"
        });


        alert(
            "₦" +
            amount.toFixed(2) +
            " sent successfully to " +
            (
                receiverData.name ||
                "user"
            )
        );


        document.getElementById(
            "toPhone"
        ).value = "";


        document.getElementById(
            "amount"
        ).value = "";


    } catch (error) {

        console.error(error);

        alert(
            "Transfer failed: " +
            error.message
        );
    }
}


/* =====================================================
   BUY AIRTIME
   ===================================================== */

async function buyAirtime() {

    if (!currentUser) return;


    const allowed =
        await requirePin();


    if (!allowed) return;


    const network =
        document.getElementById(
            "network"
        ).value;


    const phone =
        document.getElementById(
            "airtimePhone"
        ).value.trim();


    const amount =
        Number(
            document.getElementById(
                "airtimeAmount"
            ).value
        );


    if (
        !network ||
        !phone ||
        !amount ||
        amount <= 0
    ) {

        alert(
            "Please complete all airtime fields."
        );

        return;
    }


    if (
        amount >
        Number(currentUser.balance || 0)
    ) {

        alert(
            "Insufficient balance."
        );

        return;
    }


    try {

        const newBalance =
            Number(currentUser.balance)
            - amount;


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

                createdAt:
                    serverTimestamp()
            }
        );


        currentUser.balance =
            newBalance;


        updateUI();


        renderReceipt({

            type: "Airtime - " + network,

            amount: amount,

            status: "Successful"
        });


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


/* =====================================================
   ELECTRICITY / TV BILL
   ===================================================== */

async function payBill() {

    if (!currentUser) return;


    const allowed =
        await requirePin();


    if (!allowed) return;


    const service =
        document.getElementById(
            "billType"
        ).value;


    const customer =
        document.getElementById(
            "meter"
        ).value.trim();


    const amount =
        Number(
            document.getElementById(
                "billAmount"
            ).value
        );


    if (
        !service ||
        !customer ||
        !amount ||
        amount <= 0
    ) {

        alert(
            "Please complete all bill fields."
        );

        return;
    }


    if (
        amount >
        Number(currentUser.balance || 0)
    ) {

        alert(
            "Insufficient balance."
        );

        return;
    }


    try {

        const newBalance =
            Number(currentUser.balance)
            - amount;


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

                createdAt:
                    serverTimestamp()
            }
        );


        currentUser.balance =
            newBalance;


        updateUI();


        renderReceipt({

            type: service,

            amount: amount,

            status: "Successful"
        });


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


/* =====================================================
   TRANSACTION HISTORY
   ===================================================== */

async function renderHistory() {

    if (!currentUser) return;


    txList.innerHTML =
        "<p>Loading transactions...</p>";


    try {

        const transactionQuery =
            query(
                collection(
                    db,
                    "users",
                    currentUser.uid,
                    "transactions"
                ),
                orderBy(
                    "createdAt",
                    "desc"
                )
            );


        const snapshot =
            await getDocs(
                transactionQuery
            );


        txList.innerHTML = "";


        if (snapshot.empty) {

            txList.innerHTML =
                "<p>No transactions yet.</p>";

            return;
        }


        snapshot.forEach(
            transactionDoc => {

                const tx =
                    transactionDoc.data();


                const item =
                    document.createElement(
                        "div"
                    );


                item.className =
                    "transaction-item";


                let date = "";


                if (
                    tx.createdAt &&
                    typeof tx.createdAt.toDate ===
                    "function"
                ) {

                    date =
                        tx.createdAt
                            .toDate()
                            .toLocaleString();
                }


                item.innerHTML = `

                    <strong>
                        ${escapeHTML(
                            tx.type ||
                            "Transaction"
                        )}
                    </strong>

                    <br>

                    Amount:
                    ₦${Number(
                        tx.amount || 0
                    ).toFixed(2)}

                    <br>

                    Status:
                    ${escapeHTML(
                        tx.status ||
                        "Pending"
                    )}

                    ${
                        date
                            ? `<br>Date: ${date}`
                            : ""
                    }

                `;


                item.onclick =
                    function () {

                        renderReceipt({

                            type:
                                tx.type ||
                                "Transaction",

                            amount:
                                tx.amount,

                            status:
                                tx.status
                        });
                    };


                txList.appendChild(
                    item
                );
            }
        );


    } catch (error) {

        console.error(error);


        txList.innerHTML =
            "<p>Unable to load transaction history.</p>";
    }
}


/* =====================================================
   RECEIPT
   ===================================================== */

function renderReceipt(transaction) {

    currentReceipt =
        transaction;


    if (!receiptArea ||
        !receiptText) {

        return;
    }


    receiptArea.style.display =
        "block";


    receiptText.innerText = `

ARH WALLET
----------------------------

Transaction:
${transaction.type || "Transaction"}

Amount:
₦${Number(
    transaction.amount || 0
).toFixed(2)}

Status:
${transaction.status || "Successful"}

Name:
${currentUser?.name || ""}

Account:
${currentUser?.phone || ""}

Date:
${new Date().toLocaleString()}

----------------------------
Thank you for using ARH Wallet.
`;
}


/* =====================================================
   DOWNLOAD RECEIPT
   ===================================================== */

function downloadReceipt() {

    if (!currentReceipt) {

        alert(
            "No receipt available."
        );

        return;
    }


    const text =
        receiptText.innerText;


    const blob =
        new Blob(
            [text],
            {
                type: "text/plain"
            }
        );


    const url =
        URL.createObjectURL(
            blob
        );


    const link =
        document.createElement("a");


    link.href = url;


    link.download =
        "ARH-Wallet-Receipt.txt";


    document.body.appendChild(
        link
    );


    link.click();


    document.body.removeChild(
        link
    );


    URL.revokeObjectURL(
        url
    );
}


/* =====================================================
   LOGOUT
   ===================================================== */

async function logout() {

    try {

        await signOut(
            authService
        );


        currentUser = null;


        wallet.style.display =
            "none";


        auth.style.display =
            "block";


        mode = "login";


        authTitle.innerText =
            "Login";


        nameInput.style.display =
            "none";


        if (emailInput) {

            emailInput.style.display =
                "none";
        }


        phoneInput.placeholder =
            "Email / Phone Number";


        authBtn.innerText =
            "Login";


        switchText.innerText =
            "Don't have an account? Sign Up";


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
            

/* =====================================================
   FIREBASE AUTO LOGIN
   ===================================================== */

onAuthStateChanged(
    authService,
    async user => {

        if (!user) {

            currentUser = null;

            wallet.classList.add("hidden");
            wallet.style.display = "none";

            auth.style.display = "block";

            return;
        }

        try {

            const userDoc =
                await getDoc(
                    doc(
                        db,
                        "users",
                        user.uid
                    )
                );

            if (!userDoc.exists()) {

                await signOut(
                    authService
                );

                return;
            }

            currentUser = {

                uid: user.uid,

                ...userDoc.data()
            };

            openWallet();

        } catch (error) {

            console.error(
                "Unable to restore wallet:",
                error
            );
        }
    }
);

/* =====================================================
   MAKE FUNCTIONS AVAILABLE TO HTML
   ===================================================== */

window.toggleBalance =
    toggleBalance;

window.toggleSettings =
    toggleSettings;

window.closeSettings =
    closeSettings;

window.show =
    show;

window.backHome =
    backHome;

window.changeTransactionPin =
    changeTransactionPin;

window.changeLoginPassword =
    changeLoginPassword;

window.deposit =
    deposit;

window.sendMoney =
    sendMoney;

window.buyAirtime =
    buyAirtime;

window.payBill =
    payBill;

window.renderHistory =
    renderHistory;

window.renderReceipt =
    renderReceipt;

window.downloadReceipt =
    downloadReceipt;

window.logout =
    logout;


/* =====================================================
   FIREBASE READY MESSAGE
   ===================================================== */

console.log(
    "ARH Wallet Firebase script loaded successfully."
);
