let transactions = JSON.parse(
    localStorage.getItem("transactions")
) || [];

let savingsGoal = Number(
    localStorage.getItem("savingsGoal")
) || 0;

const money = (amount) =>
    "KSh " + amount.toLocaleString("en-KE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

function updateDashboard() {

    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(transaction => {

        if (transaction.type === "income") {
            totalIncome += transaction.amount;
        } else {
            totalExpenses += transaction.amount;
        }

    });

    let balance = totalIncome - totalExpenses;

    document.getElementById("balance").textContent =
        money(balance);

    document.getElementById("income").textContent =
        money(totalIncome);

    document.getElementById("expenses").textContent =
        money(totalExpenses);

    updateSavings(totalIncome, totalExpenses);

    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
}

document.getElementById("transactionForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    let type = document.getElementById("type").value;

    let description =
        document.getElementById("description").value.trim();

    let amount = Number(
        document.getElementById("amount").value
    );

    if (!description || !Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid description and amount.");
        return;
    }

    let balance = transactions.reduce((total, item) => {

        return total + (
            item.type === "income"
                ? item.amount
                : -item.amount
        );

    }, 0);

    if (type === "expense" && amount > balance) {
        alert("Insufficient balance!");
        return;
    }

    transactions.push({

        id: Date.now() + Math.random(),

        type: type,

        description: description,

        amount: amount,

        date: new Date().toLocaleDateString()

    });

    this.reset();

    updateDashboard();

    displayTransactions();

});

function displayTransactions() {

    let list = document.getElementById("transactionList");

    list.innerHTML = "";

    if (transactions.length === 0) {

        list.innerHTML =
            '<p class="empty">No transactions yet.</p>';

        return;
    }

    [...transactions].reverse().forEach(transaction => {

        let item = document.createElement("div");

        item.className = "transaction";

        let details = document.createElement("div");

        let title = document.createElement("strong");

        title.textContent = transaction.description;

        let date = document.createElement("small");

        date.textContent = transaction.date;

        details.append(title, date);

        let amount = document.createElement("span");

        amount.className = transaction.type === "income"
            ? "income-text"
            : "expense-text";

        amount.textContent =
            (transaction.type === "income" ? "+" : "-") +
            money(transaction.amount);

        let remove = document.createElement("button");

        remove.className = "delete-btn";

        remove.textContent = "Delete";

        remove.onclick = function() {

            transactions = transactions.filter(
                item => item.id !== transaction.id
            );

            updateDashboard();

            displayTransactions();

        };

        item.append(details, amount, remove);

        list.appendChild(item);

    });
}

function saveGoal() {

    let goal = Number(
        document.getElementById("goal").value
    );

    if (!Number.isFinite(goal) || goal <= 0) {

        alert("Enter a valid savings goal.");

        return;
    }

    savingsGoal = goal;

    localStorage.setItem("savingsGoal", savingsGoal);

    updateDashboard();

    alert("Savings goal saved successfully! ♡");

}

function updateSavings(income, expenses) {

    let saved = Math.max(0, income - expenses);

    let percentage = savingsGoal > 0
        ? Math.min((saved / savingsGoal) * 100, 100)
        : 0;

    document.getElementById("progressBar").style.width =
        percentage + "%";

    document.getElementById("progressText").textContent =
        savingsGoal > 0
        ? `${percentage.toFixed(1)}% completed — ${money(saved)} saved`
        : "Set a savings goal to get started ♡";

}

function downloadBackup() {
    const backup = {
        app: "Neyrus Finance",
        version: 1,
        createdAt: new Date().toISOString(),
        transactions: transactions,
        savingsGoal: savingsGoal
    };
    const file = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = "neyrus-finance-backup.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isValidBackup(backup) {
    return backup &&
        backup.app === "Neyrus Finance" &&
        backup.version === 1 &&
        Array.isArray(backup.transactions) &&
        Number.isFinite(backup.savingsGoal) &&
        backup.savingsGoal >= 0 &&
        backup.transactions.every(transaction =>
            transaction &&
            (typeof transaction.id === "string" ||
                Number.isFinite(transaction.id)) &&
            (transaction.type === "income" ||
                transaction.type === "expense") &&
            typeof transaction.description === "string" &&
            transaction.description.trim().length > 0 &&
            Number.isFinite(transaction.amount) &&
            transaction.amount > 0 &&
            typeof transaction.date === "string"
        );
}

document.getElementById("exportBackup")
    .addEventListener("click", downloadBackup);

const backupFile = document.getElementById("backupFile");

document.getElementById("chooseBackup")
    .addEventListener("click", () => backupFile.click());

backupFile.addEventListener("change", async function() {
    const file = this.files[0];

    if (!file) {
        return;
    }

    try {
        const backup = JSON.parse(await file.text());

        if (!isValidBackup(backup)) {
            throw new Error("The selected file is not a valid Neyrus Finance backup.");
        }

        if (!confirm("Restoring this backup will replace your current transactions and savings goal. Continue?")) {
            return;
        }

        const previousTransactions = localStorage.getItem("transactions");
        const previousSavingsGoal = localStorage.getItem("savingsGoal");

        try {
            localStorage.setItem(
                "transactions",
                JSON.stringify(backup.transactions)
            );
            localStorage.setItem("savingsGoal", String(backup.savingsGoal));
        } catch (error) {
            if (previousTransactions === null) {
                localStorage.removeItem("transactions");
            } else {
                localStorage.setItem("transactions", previousTransactions);
            }

            if (previousSavingsGoal === null) {
                localStorage.removeItem("savingsGoal");
            } else {
                localStorage.setItem("savingsGoal", previousSavingsGoal);
            }

            throw error;
        }

        transactions = backup.transactions;
        savingsGoal = backup.savingsGoal;
        document.getElementById("goal").value = savingsGoal || "";
        updateDashboard();
        displayTransactions();
        alert("Backup restored successfully.");
    } catch (error) {
        alert(error instanceof SyntaxError
            ? "Could not read the backup file. Choose a valid JSON backup."
            : error.message);
    } finally {
        this.value = "";
    }
});

document.getElementById("goal").value = savingsGoal || "";

updateDashboard();

displayTransactions();