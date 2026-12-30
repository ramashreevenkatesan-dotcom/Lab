/* =========================================
   LABTRACK - LAB INVENTORY MANAGEMENT
========================================= */

// STORAGE

let equipment = JSON.parse(
    localStorage.getItem("labEquipment") || "[]"
);

let issued = JSON.parse(
    localStorage.getItem("labIssued") || "[]"
);

let history = JSON.parse(
    localStorage.getItem("labHistory") || "[]"
);

let damages = JSON.parse(
    localStorage.getItem("labDamages") || "[]"
);

let scanner = null;


// =========================================
// SAVE DATA
// =========================================

function saveData() {

    localStorage.setItem(
        "labEquipment",
        JSON.stringify(equipment)
    );

    localStorage.setItem(
        "labIssued",
        JSON.stringify(issued)
    );

    localStorage.setItem(
        "labHistory",
        JSON.stringify(history)
    );

    localStorage.setItem(
        "labDamages",
        JSON.stringify(damages)
    );

}


// =========================================
// SAFE HTML DISPLAY
// =========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

}


// =========================================
// LOGIN SYSTEM
// =========================================

// Demo credentials:
// Email: admin@labtrack.com
// Password: LabTrack@123

document.getElementById("loginForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const email = document
        .getElementById("username")
        .value.trim();

    const password = document
        .getElementById("password")
        .value;

    const message = document
        .getElementById("loginMessage");


    // Email validation

    const emailValid =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);


    // Password validation

    const passwordValid =
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password);


    if (!emailValid) {

        message.textContent =
            "Please enter a valid email address.";

        return;

    }


    if (!passwordValid) {

        message.textContent =
            "Password does not meet the criteria.";

        return;

    }


    // Check demo login credentials

    if (
        email === "admin@labtrack.com" &&
        password === "LabTrack@123"
    ) {

        document
            .getElementById("loginScreen")
            .classList.add("hidden");

        document
            .getElementById("app")
            .classList.remove("hidden");

        message.textContent = "";

        refreshAll();

        showSection("dashboard");

    } else {

        message.textContent =
            "Invalid email or password.";

    }

});


// =========================================
// LOGOUT
// =========================================

function logout() {

    stopScanner();

    document
        .getElementById("app")
        .classList.add("hidden");

    document
        .getElementById("loginScreen")
        .classList.remove("hidden");

    document.getElementById("loginForm").reset();

    document.getElementById("loginMessage").textContent = "";

}


// =========================================
// NAVIGATION
// =========================================

function showSection(sectionId) {

    stopScanner();

    document.querySelectorAll(".section")
    .forEach(section => {

        section.classList.add("hidden");

    });

    document
        .getElementById(sectionId)
        .classList.remove("hidden");

    refreshAll();

}


// =========================================
// EQUIPMENT CATEGORY AUTOMATIC SELECTION
// =========================================

const categoryMap = {

    "Microscope": "Optical Equipment",

    "Computer": "Computer Hardware",

    "Keyboard": "Computer Accessories",

    "Mouse": "Computer Accessories",

    "Printer": "Output Devices",

    "Projector": "Audio Visual Equipment",

    "Multimeter": "Electrical Equipment",

    "Oscilloscope": "Electronic Testing Equipment",

    "Soldering Iron": "Electronic Tools",

    "Breadboard": "Electronic Components"

};


document.getElementById("equipmentName")
.addEventListener("change", function() {

    const selected = this.value;

    document.getElementById("category").value =
        categoryMap[selected] || "";

});


// =========================================
// ADD AND EDIT EQUIPMENT
// =========================================

document.getElementById("equipmentForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const id =
        document.getElementById("editId").value;

    const name =
        document.getElementById("equipmentName").value;

    const category =
        document.getElementById("category").value;

    const quantity =
        Number(document.getElementById("quantity").value);

    const lab =
        document.getElementById("labName").value;


    if (
        !name ||
        !category ||
        !lab ||
        !Number.isInteger(quantity) ||
        quantity < 0
    ) {

        alert("Please enter valid equipment details.");

        return;

    }


    // EDIT EXISTING EQUIPMENT

    if (id) {

        const item = equipment.find(x => x.id === id);

        if (!item) return;

        const issuedQuantity =
            item.total - item.available;

        if (quantity < issuedQuantity) {

            alert(
                "Total quantity cannot be less than issued quantity."
            );

            return;

        }

        item.name = name;

        item.category = category;

        item.total = quantity;

        item.available =
            quantity - issuedQuantity;

        item.lab = lab;

        history.unshift(
            `${name}: Equipment details updated`
        );

    }


    // ADD NEW EQUIPMENT

    else {

        const newEquipment = {

            id: "EQ" + Date.now(),

            name: name,

            category: category,

            total: quantity,

            available: quantity,

            lab: lab

        };

        equipment.push(newEquipment);

        history.unshift(
            `${name}: New equipment added`
        );

    }


    saveData();

    this.reset();

    document.getElementById("editId").value = "";

    refreshAll();

    alert("Equipment saved successfully!");

});


// =========================================
// EDIT EQUIPMENT
// =========================================

function editEquipment(id) {

    const item = equipment.find(x => x.id === id);

    if (!item) return;

    document.getElementById("editId").value =
        item.id;

    document.getElementById("equipmentName").value =
        item.name;

    document.getElementById("category").value =
        item.category;

    document.getElementById("quantity").value =
        item.total;

    document.getElementById("labName").value =
        item.lab;

    showSection("addEquipment");

}


// =========================================
// DELETE EQUIPMENT
// =========================================

function deleteEquipment(id) {

    const item = equipment.find(x => x.id === id);

    if (!item) return;


    if (item.available !== item.total) {

        alert(
            "Return all issued equipment before deleting."
        );

        return;

    }


    if (confirm("Are you sure you want to delete this equipment?")) {

        equipment = equipment.filter(
            x => x.id !== id
        );

        history.unshift(
            `${item.name}: Equipment deleted`
        );

        saveData();

        refreshAll();

        alert("Equipment deleted successfully!");

    }

}


// =========================================
// INVENTORY DISPLAY
// =========================================

function displayInventory() {

    const search = document
        .getElementById("searchInput")
        .value.toLowerCase();

    const table =
        document.getElementById("inventoryTable");

    table.innerHTML = "";


    const filteredEquipment = equipment.filter(item =>

        item.name.toLowerCase().includes(search) ||

        item.category.toLowerCase().includes(search) ||

        item.lab.toLowerCase().includes(search)

    );


    if (filteredEquipment.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="8">No equipment found.</td>
            </tr>
        `;

        return;

    }


    filteredEquipment.forEach(item => {

        let status = "Available";


        if (item.available === 0) {

            status = "Out of Stock";

        }

        else if (item.available <= 5) {

            status = "Low Stock";

        }


        const row = document.createElement("tr");

        row.innerHTML = `

            <td>${escapeHTML(item.name)}</td>

            <td>${escapeHTML(item.category)}</td>

            <td>${escapeHTML(item.lab)}</td>

            <td>${item.total}</td>

            <td>${item.available}</td>

            <td>${item.total - item.available}</td>

            <td>${status}</td>

            <td>

                <button onclick="showQR('${item.id}')">
                    QR
                </button>

                <button onclick="editEquipment('${item.id}')">
                    Edit
                </button>

                <button onclick="deleteEquipment('${item.id}')">
                    Delete
                </button>

            </td>

        `;

        table.appendChild(row);

    });

}


// =========================================
// QR CODE GENERATION
// =========================================

function showQR(id) {

    const item = equipment.find(x => x.id === id);

    if (!item) return;

    showSection("qrSection");


    document.getElementById("scanResult").innerHTML = `

        <h3>${escapeHTML(item.name)} - QR Code</h3>

        <p>Equipment ID: ${escapeHTML(item.id)}</p>

        <div id="qrCode"></div>

        <p>Scan this QR code to view equipment details.</p>

    `;


    new QRCode(
        document.getElementById("qrCode"),
        {
            text: item.id,
            width: 180,
            height: 180
        }
    );

}


// =========================================
// QR CODE SCANNER
// =========================================

async function startScanner() {

    if (scanner) return;

    if (typeof Html5Qrcode === "undefined") {

        alert("QR scanner library could not load.");

        return;

    }

    scanner = new Html5Qrcode("reader");

    try {

        await scanner.start(

            { facingMode: "environment" },

            {
                fps: 10,
                qrbox: 250
            },

            decodedText => {

                showScannedEquipment(decodedText);

                stopScanner();

            },

            () => {}

        );

    }

    catch (error) {

        scanner = null;

        alert(
            "Camera could not start. Allow camera permission and use HTTPS or localhost."
        );

    }

}


// =========================================
// STOP QR SCANNER
// =========================================

async function stopScanner() {

    if (!scanner) return;

    const currentScanner = scanner;

    scanner = null;

    try {

        if (currentScanner.isScanning) {

            await currentScanner.stop();

        }

        currentScanner.clear();

    }

    catch (error) {

        console.log("Scanner stop:", error);

    }

}


// =========================================
// SHOW SCANNED EQUIPMENT DETAILS
// =========================================

function showScannedEquipment(id) {

    const item = equipment.find(x => x.id === id);

    const result =
        document.getElementById("scanResult");


    if (!item) {

        result.textContent =
            "Equipment not found in inventory.";

        return;

    }


    const issuedQuantity =
        item.total - item.available;


    result.innerHTML = `

        <h3>Equipment Details</h3>

        <p>
            <strong>Equipment:</strong>
            ${escapeHTML(item.name)}
        </p>

        <p>
            <strong>Category:</strong>
            ${escapeHTML(item.category)}
        </p>

        <p>
            <strong>Laboratory:</strong>
            ${escapeHTML(item.lab)}
        </p>

        <p>
            <strong>Total Stock:</strong>
            ${item.total}
        </p>

        <p>
            <strong>Available Stock:</strong>
            ${item.available}
        </p>

        <p>
            <strong>Issued Stock:</strong>
            ${issuedQuantity}
        </p>

        <p>
            <strong>Equipment ID:</strong>
            ${escapeHTML(item.id)}
        </p>

        <button onclick="showSection('issueSection')">
            Go to Issue / Return
        </button>

    `;

}


// =========================================
// ISSUE EQUIPMENT
// =========================================

document.getElementById("issueForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const id =
        document.getElementById("issueEquipment").value;

    const borrower =
        document.getElementById("borrower").value.trim();

    const quantity =
        Number(document.getElementById("issueQuantity").value);


    const item = equipment.find(x => x.id === id);


    if (!item || !borrower) {

        alert("Please enter valid issue details.");

        return;

    }


    if (
        !Number.isInteger(quantity) ||
        quantity < 1
    ) {

        alert("Enter a valid quantity.");

        return;

    }


    if (quantity > item.available) {

        alert("Not enough stock available!");

        return;

    }


    // Reduce available stock

    item.available -= quantity;


    // Store issue details

    issued.push({

        issueId: "IS" + Date.now(),

        equipmentId: id,

        name: item.name,

        borrower: borrower,

        quantity: quantity,

        date: new Date().toLocaleString()

    });


    history.unshift(

        `${item.name}: ${quantity} issued to ${borrower} on ${new Date().toLocaleString()}`

    );


    saveData();

    this.reset();

    refreshAll();

    alert("Equipment issued successfully!");

});


// =========================================
// RETURN EQUIPMENT
// =========================================

function returnEquipment(issueId) {

    const record = issued.find(
        x => x.issueId === issueId
    );

    if (!record) return;


    const item = equipment.find(
        x => x.id === record.equipmentId
    );

    if (!item) {

        alert("Equipment record not found.");

        return;

    }


    item.available += record.quantity;


    history.unshift(

        `${record.name}: ${record.quantity} returned by ${record.borrower} on ${new Date().toLocaleString()}`

    );


    issued = issued.filter(
        x => x.issueId !== issueId
    );


    saveData();

    refreshAll();

    alert("Equipment returned successfully!");

}


// =========================================
// DAMAGE REPORT
// =========================================

document.getElementById("damageForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const id =
        document.getElementById("damageEquipment").value;

    const description =
        document.getElementById("damageDescription")
        .value.trim();


    const item = equipment.find(x => x.id === id);


    if (!item || !description) {

        alert("Please enter damage details.");

        return;

    }


    damages.unshift({

        name: item.name,

        description: description,

        date: new Date().toLocaleString()

    });


    history.unshift(
        `${item.name}: Damage report submitted`
    );


    saveData();

    this.reset();

    refreshAll();

    alert("Damage report submitted successfully!");

});


// =========================================
// DOWNLOAD CSV REPORT
// =========================================

function downloadReport() {

    const rows = [

        [
            "Equipment ID",
            "Equipment Name",
            "Category",
            "Laboratory",
            "Total Stock",
            "Available Stock",
            "Issued Stock"
        ]

    ];


    equipment.forEach(item => {

        rows.push([

            item.id,

            item.name,

            item.category,

            item.lab,

            item.total,

            item.available,

            item.total - item.available

        ]);

    });


    const csv = rows.map(row =>

        row.map(value =>

            '"' + String(value).replace(/"/g, '""') + '"'

        ).join(",")

    ).join("\n");


    const blob = new Blob(

        ["\uFEFF" + csv],

        { type: "text/csv;charset=utf-8;" }

    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "LabTrack_Inventory_Report.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

}


// =========================================
// DASHBOARD AND ALL DATA REFRESH
// =========================================

function refreshAll() {

    // Total quantity

    const total = equipment.reduce(

        (sum, item) => sum + item.total,

        0

    );


    // Available quantity

    const available = equipment.reduce(

        (sum, item) => sum + item.available,

        0

    );


    // Count of low-stock equipment types

    const low = equipment.filter(

        item => item.available > 0 &&
                item.available <= 5

    ).length;


    // Count of out-of-stock equipment types

    const out = equipment.filter(

        item => item.available === 0

    ).length;


    document.getElementById("totalCount")
        .textContent = total;

    document.getElementById("availableCount")
        .textContent = available;

    document.getElementById("lowCount")
        .textContent = low;

    document.getElementById("outCount")
        .textContent = out;


    // STOCK ALERTS

    const alerts =
        document.getElementById("alerts");

    const alertItems = equipment.filter(

        item => item.available <= 5

    );


    if (alertItems.length === 0) {

        alerts.textContent = "No stock alerts.";

    }

    else {

        alerts.innerHTML = alertItems.map(item => `

            <div class="alert">

                <strong>${escapeHTML(item.name)}</strong>:

                ${
                    item.available === 0
                    ? "Out of Stock - Replenishment required"
                    : `Low Stock - Only ${item.available} available`
                }

            </div>

        `).join("");

    }


    // INVENTORY TABLE

    displayInventory();


    // ISSUE EQUIPMENT DROPDOWN

    const issueDropdown =
        document.getElementById("issueEquipment");

    issueDropdown.innerHTML = `

        <option value="">Select Equipment</option>

    `;


    equipment.forEach(item => {

        const option = document.createElement("option");

        option.value = item.id;

        option.textContent =
            `${item.name} (${item.available} available)`;

        option.disabled = item.available === 0;

        issueDropdown.appendChild(option);

    });


    // DAMAGE EQUIPMENT DROPDOWN

    const damageDropdown =
        document.getElementById("damageEquipment");

    damageDropdown.innerHTML = `

        <option value="">Select Equipment</option>

    `;


    equipment.forEach(item => {

        const option = document.createElement("option");

        option.value = item.id;

        option.textContent = item.name;

        damageDropdown.appendChild(option);

    });
    // RETURN EQUIPMENT

function returnEquipment(issueId) {

    const issueIndex = issued.findIndex(
        record => record.issueId === issueId
    );

    if (issueIndex === -1) {
        alert("Issued record not found!");
        return;
    }

    const record = issued[issueIndex];

    const item = equipment.find(
        eq => eq.id === record.equipmentId
    );

    if (!item) {
        alert("Equipment not found!");
        return;
    }

    item.available += Number(record.quantity);

    history.push({
        action: "Returned",
        name: record.name,
        borrower: record.borrower,
        quantity: record.quantity,
        date: new Date().toLocaleString()
    });

    issued.splice(issueIndex, 1);

    saveData();
    refreshAll();

    alert("Equipment returned successfully!");
}


// DAMAGE REPORT

document.getElementById("damageForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const equipmentId = document.getElementById("damageEquipment").value;
    const description = document.getElementById("damageDescription").value;

    const item = equipment.find(eq => eq.id === equipmentId);

    if (!item) {
        alert("Please select equipment!");
        return;
    }

    damages.push({
        name: item.name,
        description: description,
        date: new Date().toLocaleString()
    });

    saveData();

    this.reset();

    refreshAll();

    alert("Damage report submitted!");
});


// DOWNLOAD REPORT

function downloadReport() {

    let csv = "Equipment,Category,Total Quantity,Available Quantity,Status\n";

    equipment.forEach(item => {

        let status = "Available";

        if (item.available === 0) {
            status = "Out of Stock";
        } else if (item.available <= 5) {
            status = "Low Stock";
        }

        csv += `"${item.name}","${item.category}",${item.quantity},${item.available},"${status}"\n`;
    });

    const blob = new Blob([csv], {
        type: "text/csv"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "LabTrack_Inventory_Report.csv";

    link.click();

    URL.revokeObjectURL(url);
}


// REFRESH ALL DATA

function refreshAll() {

    updateDashboard();

    displayInventory();

    displayIssuedEquipment();

    displayHistory();

    displayDamages();

    updateIssueDropdown();

    updateDamageDropdown();

    displayAlerts();
}


// INITIAL LOAD

refreshAll();
}