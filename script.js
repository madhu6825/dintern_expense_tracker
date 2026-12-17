
/* ==========================================
   MONEY MATE - COMPLETE EXPENSE TRACKER
   Demo Account System + Savings Goals
   + Animated Money Counter
========================================== */

// 1. STORAGE AND ACCOUNT DATA

const ACCOUNTS_KEY = "moneyMateAccounts";
const CURRENT_USER_KEY = "moneyMateCurrentUser";

let accounts = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
let currentEmail = localStorage.getItem(CURRENT_USER_KEY);

let categoryChart = null;
let monthlyChart = null;

const $ = id => document.getElementById(id);

function saveAccounts() {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function currentAccount() {
    return accounts[currentEmail];
}

function formatCurrency(amount) {
    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    });
}

function getMonthKey(dateValue) {
    const date = new Date(dateValue);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getCurrentMonth() {
    return getMonthKey(new Date());
}


// 2. ANIMATED MONEY COUNTER

function animateMoneyCounter() {
    const counter = $("moneyCounter");

    if (!counter) return;

    const target = 10000;
    const duration = 2500;
    const startTime = performance.now();

    counter.textContent = "₹0";

    function updateCounter(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Smooth counting effect
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        const currentAmount = Math.floor(target * easedProgress);

        counter.textContent =
            "₹" + currentAmount.toLocaleString("en-IN");

        if (progress < 1) {
            requestAnimationFrame(updateCounter);
        } else {
            counter.textContent = "₹10,000";
        }
    }

    requestAnimationFrame(updateCounter);
}


// 3. LOGIN AND SIGNUP TABS

$("loginTab").addEventListener("click", () => {
    $("loginForm").classList.remove("hidden");
    $("signupForm").classList.add("hidden");

    $("loginTab").classList.add("active");
    $("signupTab").classList.remove("active");

    $("loginMessage").textContent = "";
});

$("signupTab").addEventListener("click", () => {
    $("signupForm").classList.remove("hidden");
    $("loginForm").classList.add("hidden");

    $("signupTab").classList.add("active");
    $("loginTab").classList.remove("active");

    $("signupMessage").textContent = "";
});


// 4. CREATE ACCOUNT

$("signupForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("signupName").value.trim();
    const email = $("signupEmail").value.trim().toLowerCase();
    const password = $("signupPassword").value;

    if (name.length < 2) {
        $("signupMessage").textContent = "Please enter a valid name.";
        return;
    }

    if (password.length < 6) {
        $("signupMessage").textContent = "Password must contain at least 6 characters.";
        return;
    }

    if (accounts[email]) {
        $("signupMessage").textContent = "This account already exists. Please log in.";
        return;
    }

    accounts[email] = {
        name,
        email,
        password,
        transactions: [],
        budget: 0,
        darkMode: false,
        goals: []
    };

    saveAccounts();

    $("signupForm").reset();
    $("signupMessage").style.color = "#159b70";
    $("signupMessage").textContent = "Account created successfully! Please log in.";

    $("loginTab").click();
    $("loginEmail").value = email;
});


// 5. LOGIN

$("loginForm").addEventListener("submit", event => {
    event.preventDefault();

    const email = $("loginEmail").value.trim().toLowerCase();
    const password = $("loginPassword").value;

    if (!accounts[email] || accounts[email].password !== password) {
        $("loginMessage").textContent = "Incorrect email or password.";
        return;
    }

    currentEmail = email;
    localStorage.setItem(CURRENT_USER_KEY, currentEmail);

    // Support accounts created before the savings feature.
    accounts[email].transactions = accounts[email].transactions || [];
    accounts[email].goals = accounts[email].goals || [];

    saveAccounts();

    $("loginForm").reset();
    $("loginMessage").textContent = "";

    showDashboard();
});


// 6. LOGOUT

$("logoutButton").addEventListener("click", () => {
    currentEmail = null;
    localStorage.removeItem(CURRENT_USER_KEY);

    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    if (monthlyChart) {
        monthlyChart.destroy();
        monthlyChart = null;
    }

    $("appPage").classList.add("hidden");
    $("authPage").classList.remove("hidden");

    // Restart money counter after logout.
    animateMoneyCounter();

    $("loginTab").click();
});


// 7. SHOW DASHBOARD

function showDashboard() {
    if (!currentEmail || !accounts[currentEmail]) {
        $("appPage").classList.add("hidden");
        $("authPage").classList.remove("hidden");

        return;
    }

    const account = currentAccount();

    // Make sure older accounts have the required data.
    account.transactions = account.transactions || [];
    account.goals = account.goals || [];

    $("authPage").classList.add("hidden");
    $("appPage").classList.remove("hidden");

    $("welcomeName").textContent = account.name;
    $("sidebarName").textContent = account.name;
    $("sidebarAvatar").textContent = account.name.charAt(0).toUpperCase();

    $("profileName").value = account.name;
    $("profileEmail").value = account.email;
    $("budgetAmount").value = account.budget || "";

    document.body.classList.toggle("dark-mode", !!account.darkMode);

    $("themeButton").textContent = account.darkMode
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    updateDashboard();
}


// 8. INCOME, EXPENSE AND BALANCE SUMMARY

function updateSummary() {
    const transactions = currentAccount().transactions;

    const totalIncome = transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalExpenses = transactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const balance = totalIncome - totalExpenses;

    $("totalIncome").textContent = formatCurrency(totalIncome);
    $("totalExpenses").textContent = formatCurrency(totalExpenses);
    $("balance").textContent = formatCurrency(balance);
}


// 9. ADD INCOME OR EXPENSE

$("transactionForm").addEventListener("submit", event => {
    event.preventDefault();

    const title = $("title").value.trim();
    const amount = Number($("amount").value);
    const type = $("type").value;
    const category = $("category").value;

    if (
        !title ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !["income", "expense"].includes(type) ||
        !category
    ) {
        showNotification("Please enter valid transaction details.");
        return;
    }

    const transaction = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        title,
        amount,
        type,
        category,
        date: new Date().toISOString()
    };

    currentAccount().transactions.unshift(transaction);

    saveAccounts();

    $("transactionForm").reset();

    updateDashboard();

    showNotification(
        type === "income"
            ? "Income added successfully!"
            : "Expense added successfully!"
    );
});


// 10. DISPLAY TRANSACTIONS

function displayTransactions() {
    const list = $("transactionList");
    list.innerHTML = "";

    const account = currentAccount();

    const searchText = $("searchInput").value.trim().toLowerCase();
    const selectedType = $("typeFilter").value;
    const selectedCategory = $("categoryFilter").value;

    const filtered = account.transactions.filter(transaction => {
        const matchesSearch = transaction.title.toLowerCase().includes(searchText);

        const matchesType =
            selectedType === "all" || transaction.type === selectedType;

        const matchesCategory =
            selectedCategory === "all" ||
            transaction.category === selectedCategory;

        return matchesSearch && matchesType && matchesCategory;
    });

    if (filtered.length === 0) {
        $("emptyState").classList.remove("hidden");

        const hasTransactions = account.transactions.length > 0;

        $("emptyState").querySelector("h3").textContent =
            hasTransactions ? "No Matching Transactions" : "No Transactions Yet";

        $("emptyState").querySelector("p").textContent =
            hasTransactions
                ? "Try changing your search or filters."
                : "Add your first transaction to start tracking your money!";

        return;
    }

    $("emptyState").classList.add("hidden");

    filtered.forEach(transaction => {
        const row = document.createElement("tr");

        const titleCell = document.createElement("td");
        titleCell.className = "transaction-name";
        titleCell.textContent = transaction.title;

        const categoryCell = document.createElement("td");
        const categoryBadge = document.createElement("span");

        categoryBadge.className = "category-badge";
        categoryBadge.textContent = transaction.category;
        categoryCell.appendChild(categoryBadge);

        const typeCell = document.createElement("td");
        const typeBadge = document.createElement("span");

        typeBadge.className = transaction.type === "income"
            ? "type-badge income-badge"
            : "type-badge expense-badge";

        typeBadge.textContent =
            transaction.type === "income" ? "Income" : "Expense";

        typeCell.appendChild(typeBadge);

        const amountCell = document.createElement("td");

        amountCell.className = transaction.type === "income"
            ? "income-amount"
            : "expense-amount";

        amountCell.textContent =
            (transaction.type === "income" ? "+" : "-") +
            formatCurrency(transaction.amount);

        const dateCell = document.createElement("td");
        dateCell.textContent =
            new Date(transaction.date).toLocaleDateString("en-IN");

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        actionCell.appendChild(deleteButton);

        row.append(
            titleCell,
            categoryCell,
            typeCell,
            amountCell,
            dateCell,
            actionCell
        );

        list.appendChild(row);
    });
}


// 11. DELETE TRANSACTION

function deleteTransaction(id) {
    const account = currentAccount();

    account.transactions = account.transactions.filter(
        transaction => transaction.id !== id
    );

    saveAccounts();
    updateDashboard();

    showNotification("Transaction deleted successfully!");
}


// 12. SEARCH AND FILTER

$("searchInput").addEventListener("input", displayTransactions);
$("typeFilter").addEventListener("change", displayTransactions);
$("categoryFilter").addEventListener("change", displayTransactions);


// 13. MONTHLY BUDGET

$("budgetForm").addEventListener("submit", event => {
    event.preventDefault();

    const budget = Number($("budgetAmount").value);

    if (!Number.isFinite(budget) || budget <= 0) {
        showNotification("Please enter a valid budget.");
        return;
    }

    currentAccount().budget = budget;

    saveAccounts();
    updateBudget();
    updateMonthlyChart();

    showNotification("Monthly budget saved successfully!");
});

function updateBudget() {
    const account = currentAccount();

    const budget = Number(account.budget) || 0;
    const currentMonth = getCurrentMonth();

    const spent = account.transactions
        .filter(t =>
            t.type === "expense" &&
            getMonthKey(t.date) === currentMonth
        )
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const remaining = budget - spent;

    $("budgetSpent").textContent = formatCurrency(spent);

    $("budgetTotal").textContent = budget
        ? formatCurrency(budget)
        : "Not set";

    const percentage = budget > 0
        ? Math.min((spent / budget) * 100, 100)
        : 0;

    $("budgetProgress").style.width = percentage + "%";

    if (!budget) {
        $("budgetMessage").textContent =
            "Set a budget to start tracking your spending.";

        $("budgetProgress").style.background = "var(--primary)";
    } else if (spent > budget) {
        $("budgetMessage").textContent =
            "You have exceeded your monthly budget!";

        $("budgetProgress").style.background = "#df5570";
    } else {
        $("budgetMessage").textContent =
            `You have ${formatCurrency(remaining)} remaining this month.`;

        $("budgetProgress").style.background = "#159b70";
    }
}


// 14. SAVINGS GOALS - CREATE A GOAL

$("goalForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("goalName").value.trim();
    const target = Number($("goalTarget").value);
    const saved = Number($("goalSaved").value);

    if (!name) {
        showGoalNotification("Please enter a goal name.");
        return;
    }

    if (!Number.isFinite(target) || target <= 0) {
        showGoalNotification("Please enter a valid target amount.");
        return;
    }

    if (!Number.isFinite(saved) || saved < 0) {
        showGoalNotification("Please enter a valid saved amount.");
        return;
    }

    if (saved > target) {
        showGoalNotification("Your initial savings cannot exceed the target.");
        return;
    }

    const goal = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        name,
        target,
        saved,
        createdAt: new Date().toISOString()
    };

    const account = currentAccount();

    account.goals = account.goals || [];
    account.goals.push(goal);

    saveAccounts();

    $("goalForm").reset();

    updateSavingsGoals();

    showGoalNotification("Your savings goal was created successfully!");
});


// 15. SAVINGS GOALS - DISPLAY GOALS

function updateSavingsGoals() {
    const account = currentAccount();
    const goals = account.goals || [];

    const goalsList = $("goalsList");
    goalsList.innerHTML = "";

    const totalSaved = goals.reduce(
        (sum, goal) => sum + Number(goal.saved), 0
    );

    const totalTarget = goals.reduce(
        (sum, goal) => sum + Number(goal.target), 0
    );

    $("totalGoals").textContent = goals.length;
    $("totalSaved").textContent = formatCurrency(totalSaved);
    $("totalTarget").textContent = formatCurrency(totalTarget);

    if (goals.length === 0) {
        $("goalsEmptyState").classList.remove("hidden");
        return;
    }

    $("goalsEmptyState").classList.add("hidden");

    goals.forEach(goal => {
        const target = Number(goal.target);
        const saved = Number(goal.saved);

        const percentage = target > 0
            ? Math.min((saved / target) * 100, 100)
            : 0;

        const remaining = Math.max(target - saved, 0);

        const card = document.createElement("div");
        card.className = "goal-card";

        const top = document.createElement("div");
        top.className = "goal-card-top";

        const heading = document.createElement("h3");
        heading.textContent = "🎯 " + goal.name;

        const percent = document.createElement("span");
        percent.className = "goal-percentage";
        percent.textContent = Math.round(percentage) + "%";

        top.append(heading, percent);

        const amounts = document.createElement("div");
        amounts.className = "goal-amounts";

        const savedText = document.createElement("span");
        savedText.textContent = "Saved: " + formatCurrency(saved);

        const targetText = document.createElement("span");
        targetText.textContent = "Target: " + formatCurrency(target);

        amounts.append(savedText, targetText);

        const progressTrack = document.createElement("div");
        progressTrack.className = "goal-progress-track";

        const progressFill = document.createElement("div");
        progressFill.className = "goal-progress-fill";
        progressFill.style.width = percentage + "%";

        progressTrack.appendChild(progressFill);

        card.append(top, amounts, progressTrack);

        const message = document.createElement("p");

        if (saved >= target) {
            message.className = "goal-completed";
            message.textContent = "🎉 Congratulations! Goal completed!";
        } else {
            message.className = "muted";
            message.style.marginTop = "10px";
            message.textContent =
                "Remaining: " + formatCurrency(remaining);
        }

        card.appendChild(message);

        if (saved < target) {
            const actions = document.createElement("div");
            actions.className = "goal-actions";

            const contributionInput = document.createElement("input");
            contributionInput.type = "number";
            contributionInput.min = "0.01";
            contributionInput.step = "0.01";
            contributionInput.placeholder = "Amount to add";
            contributionInput.setAttribute(
                "aria-label",
                "Amount to add to " + goal.name
            );

            const addButton = document.createElement("button");
            addButton.type = "button";
            addButton.className = "goal-add-btn";
            addButton.textContent = "＋ Add Savings";

            addButton.addEventListener("click", () => {
                const amount = Number(contributionInput.value);

                if (!Number.isFinite(amount) || amount <= 0) {
                    showGoalNotification("Enter a valid savings amount.");
                    return;
                }

                if (amount > remaining) {
                    showGoalNotification(
                        "You can add up to " + formatCurrency(remaining) + "."
                    );
                    return;
                }

                goal.saved += amount;

                saveAccounts();
                updateSavingsGoals();

                showGoalNotification("Savings added successfully!");
            });

            actions.append(contributionInput, addButton);
            card.appendChild(actions);
        }

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.style.marginTop = "12px";
        deleteButton.textContent = "Delete Goal";

        deleteButton.addEventListener("click", () => {
            deleteSavingsGoal(goal.id);
        });

        card.appendChild(deleteButton);

        goalsList.appendChild(card);
    });
}


// 16. SAVINGS GOALS - DELETE GOAL

function deleteSavingsGoal(id) {
    const account = currentAccount();

    account.goals = account.goals.filter(
        goal => goal.id !== id
    );

    saveAccounts();

    updateSavingsGoals();

    showGoalNotification("Savings goal deleted.");
}


// 17. SAVINGS GOALS - NOTIFICATIONS

function showGoalNotification(message) {
    const element = $("goalNotification");

    element.textContent = message;

    element.style.color = message.toLowerCase().includes("success")
        ? "#159b70"
        : "#df5570";

    setTimeout(() => {
        element.textContent = "";
    }, 3500);
}


// 18. EXPENSE BY CATEGORY CHART

function updateCategoryChart() {
    const expenses = currentAccount().transactions.filter(
        t => t.type === "expense"
    );

    const totals = {};

    expenses.forEach(transaction => {
        totals[transaction.category] =
            (totals[transaction.category] || 0) +
            Number(transaction.amount);
    });

    const labels = Object.keys(totals);
    const values = Object.values(totals);

    const hasExpenses = values.length > 0;

    if (categoryChart) {
        categoryChart.destroy();
    }

    categoryChart = new Chart($("categoryChart"), {
        type: "doughnut",

        data: {
            labels: hasExpenses ? labels : ["No expenses yet"],

            datasets: [{
                data: hasExpenses ? values : [1],

                backgroundColor: hasExpenses
                    ? [
                        "#7654d6",
                        "#f08ba8",
                        "#46b89a",
                        "#f3b65d",
                        "#65a8dc",
                        "#a78bca",
                        "#e47768",
                        "#77b8c9",
                        "#9baf6d",
                        "#c5a0d8"
                    ]
                    : ["#e9e6ef"],

                borderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: hasExpenses,
                    position: "bottom"
                },

                tooltip: {
                    enabled: hasExpenses,

                    callbacks: {
                        label: context =>
                            `${context.label}: ${formatCurrency(context.raw)}`
                    }
                }
            }
        },

        plugins: [{
            id: "emptyChartMessage",

            afterDraw(chart) {
                if (hasExpenses) return;

                const { ctx, chartArea } = chart;

                if (!chartArea) return;

                ctx.save();

                ctx.font = "bold 15px Arial";
                ctx.fillStyle = "#888";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";

                ctx.fillText(
                    "No expenses yet",
                    (chartArea.left + chartArea.right) / 2,
                    (chartArea.top + chartArea.bottom) / 2
                );

                ctx.restore();
            }
        }]
    });
}


// 19. MONTHLY INCOME, EXPENSE AND BUDGET CHART

function updateMonthlyChart() {
    const transactions = currentAccount().transactions;
    const budget = Number(currentAccount().budget) || 0;

    const labels = [];
    const incomeValues = [];
    const expenseValues = [];
    const budgetValues = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date();

        date.setDate(1);
        date.setMonth(date.getMonth() - i);

        const monthKey = getMonthKey(date);

        labels.push(
            date.toLocaleDateString("en-IN", {
                month: "short",
                year: "2-digit"
            })
        );

        const monthTransactions = transactions.filter(
            t => getMonthKey(t.date) === monthKey
        );

        const income = monthTransactions
            .filter(t => t.type === "income")
            .reduce((sum, t) => sum + Number(t.amount), 0);

        const expenses = monthTransactions
            .filter(t => t.type === "expense")
            .reduce((sum, t) => sum + Number(t.amount), 0);

        incomeValues.push(income);
        expenseValues.push(expenses);

        budgetValues.push(i === 0 && budget > 0 ? budget : null);
    }

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    monthlyChart = new Chart($("monthlyChart"), {
        type: "bar",

        data: {
            labels,

            datasets: [
                {
                    label: "Income",
                    data: incomeValues,
                    backgroundColor: "#46b89a",
                    borderRadius: 5
                },

                {
                    label: "Expenses",
                    data: expenseValues,
                    backgroundColor: "#f08ba8",
                    borderRadius: 5
                },

                {
                    type: "line",
                    label: "Monthly Budget",
                    data: budgetValues,
                    borderColor: "#7654d6",
                    backgroundColor: "#7654d6",
                    borderWidth: 3,
                    pointRadius: 5,
                    spanGaps: false
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,

                    ticks: {
                        callback: value =>
                            "₹" + Number(value).toLocaleString("en-IN")
                    }
                }
            },

            plugins: {
                legend: {
                    position: "bottom"
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            context.dataset.label + ": " +
                            formatCurrency(context.raw)
                    }
                }
            }
        }
    });
}


// 20. DOWNLOAD CSV REPORT

$("exportButton").addEventListener("click", () => {
    const transactions = currentAccount().transactions;

    if (transactions.length === 0) {
        showNotification("There are no transactions to export.");
        return;
    }

    const rows = [
        ["Title", "Category", "Type", "Amount (INR)", "Date"],

        ...transactions.map(t => [
            t.title,
            t.category,
            t.type,
            t.amount,
            new Date(t.date).toLocaleDateString("en-IN")
        ])
    ];

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "MoneyMate-Transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showNotification("Your CSV report has been downloaded!");
});


// 21. PROFILE UPDATE

$("profileForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("profileName").value.trim();

    if (name.length < 2) {
        $("profileMessage").textContent = "Please enter a valid name.";
        return;
    }

    currentAccount().name = name;

    saveAccounts();

    $("welcomeName").textContent = name;
    $("sidebarName").textContent = name;
    $("sidebarAvatar").textContent = name.charAt(0).toUpperCase();

    $("profileMessage").style.color = "#159b70";
    $("profileMessage").textContent = "Profile updated successfully!";
});


// 22. DARK MODE

$("themeButton").addEventListener("click", () => {
    const account = currentAccount();

    account.darkMode = !account.darkMode;

    document.body.classList.toggle("dark-mode", account.darkMode);

    $("themeButton").textContent = account.darkMode
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    saveAccounts();
});


// 23. GENERAL NOTIFICATIONS

let notificationTimer;

function showNotification(message) {
    const element = $("notification");

    element.textContent = message;

    clearTimeout(notificationTimer);

    notificationTimer = setTimeout(() => {
        element.textContent = "";
    }, 3000);
}


// 24. UPDATE COMPLETE DASHBOARD

function updateDashboard() {
    updateSummary();
    displayTransactions();
    updateBudget();
    updateCategoryChart();
    updateMonthlyChart();
    updateSavingsGoals();
}


// 25. NAVIGATION ACTIVE STATE

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});


// 26. START APPLICATION

// Show the money counter on the login page.
animateMoneyCounter();

// Load the dashboard or login page.
showDashboard();
