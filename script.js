const giftGrid = document.getElementById("gift-grid");
const addGiftBtn = document.getElementById("add-gift-btn");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");

let wishlist = JSON.parse(localStorage.getItem("santaWishlist")) || [];
let editingId = null;

function init() {
    createModal();
    renderWishlist();
    updateStats();
    createSnowfall();
}

init();

function createModal() {
    const modal = document.createElement("div");

    modal.id = "gift-modal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <div class="gift-modal">
            <button class="close-modal" id="close-modal">&times;</button>

            <span class="eyebrow">✦ NORTH POLE GIFT REGISTRY ✦</span>

            <h2 id="modal-title">Add a Christmas Wish</h2>

            <p class="modal-description">
                Tell Santa what your heart desires.
            </p>

            <form id="gift-form">
                <label for="gift-name">Gift Name</label>
                <input type="text" id="gift-name" placeholder="What would you like?" required maxlength="60">

                <label for="gift-price">Estimated Price (₹)</label>
                <input type="number" id="gift-price" placeholder="Enter price" min="0" max="10000000" step="0.01" required>

                <label for="gift-category">Category</label>
                <select id="gift-category" required>
                    <option value="electronics">Electronics</option>
                    <option value="gaming">Gaming</option>
                    <option value="fashion">Fashion</option>
                    <option value="books">Books</option>
                    <option value="other">Other</option>
                </select>

                <label for="gift-priority">Priority</label>
                <select id="gift-priority" required>
                    <option value="high">High Priority</option>
                    <option value="medium" selected>Medium Priority</option>
                    <option value="low">Low Priority</option>
                </select>

                <label for="gift-description">Why do you want it?</label>
                <textarea id="gift-description" placeholder="Write a little note to Santa..." maxlength="180"></textarea>

                <button type="submit" class="submit-gift-btn">
                    🎁 Save My Wish
                </button>
            </form>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("close-modal").addEventListener("click", closeModal);

    modal.addEventListener("click", event => {
        if (event.target === modal) closeModal();
    });

    document.getElementById("gift-form").addEventListener("submit", saveGift);
}

function openModal(gift = null) {
    const modal = document.getElementById("gift-modal");
    const form = document.getElementById("gift-form");

    form.reset();

    editingId = gift ? gift.id : null;

    document.getElementById("modal-title").textContent =
        gift ? "Edit Your Christmas Wish" : "Add a Christmas Wish";

    if (gift) {
        document.getElementById("gift-name").value = gift.name;
        document.getElementById("gift-price").value = gift.price;
        document.getElementById("gift-category").value = gift.category;
        document.getElementById("gift-priority").value = gift.priority;
        document.getElementById("gift-description").value = gift.description || "";
    }

    modal.classList.add("active");
    document.getElementById("gift-name").focus();
}

function closeModal() {
    document.getElementById("gift-modal").classList.remove("active");
    editingId = null;
}

function saveGift(event) {
    event.preventDefault();

    const name = document.getElementById("gift-name").value.trim();
    const price = Number(document.getElementById("gift-price").value);
    const category = document.getElementById("gift-category").value;
    const priority = document.getElementById("gift-priority").value;
    const description = document.getElementById("gift-description").value.trim();

    if (!name || !Number.isFinite(price) || price < 0) {
        alert("Please enter valid gift details!");
        return;
    }

    if (editingId !== null) {
        const gift = wishlist.find(item => item.id === editingId);

        if (gift) {
            gift.name = name;
            gift.price = price;
            gift.category = category;
            gift.priority = priority;
            gift.description = description;
        }
    } else {
        wishlist.push({
            id: Date.now(),
            name,
            price,
            category,
            priority,
            description,
            favorite: false,
            createdAt: Date.now()
        });
    }

    saveData();
    closeModal();
    renderWishlist();
    updateStats();
}

function saveData() {
    localStorage.setItem("santaWishlist", JSON.stringify(wishlist));
}

function renderWishlist() {
    const search = searchInput.value.toLowerCase();
    const category = categoryFilter.value;
    const sort = sortSelect.value;

    let filteredGifts = wishlist.filter(gift => {
        const matchesSearch =
            gift.name.toLowerCase().includes(search) ||
            gift.category.toLowerCase().includes(search);

        const matchesCategory =
            category === "all" || gift.category === category;

        return matchesSearch && matchesCategory;
    });

    if (sort === "price-low") {
        filteredGifts.sort((a, b) => a.price - b.price);
    } else if (sort === "price-high") {
        filteredGifts.sort((a, b) => b.price - a.price);
    } else if (sort === "priority") {
        const priorityOrder = {
            high: 1,
            medium: 2,
            low: 3
        };

        filteredGifts.sort((a, b) =>
            priorityOrder[a.priority] - priorityOrder[b.priority]
        );
    } else if (sort === "name") {
        filteredGifts.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (filteredGifts.length === 0) {
        giftGrid.innerHTML = `
            <div class="empty-state">
                <div>🎁</div>
                <h3>${wishlist.length ? "No matching gifts!" : "Your wishlist is waiting!"}</h3>
                <p>${wishlist.length ? "Try another search or category." : "Add your first Christmas wish to get started."}</p>
            </div>
        `;
        return;
    }

    giftGrid.innerHTML = filteredGifts.map(gift => `
        <article class="gift-card">
            <div class="gift-card-top">
                <span class="gift-category">${escapeHTML(gift.category)}</span>
                <button class="favorite-btn ${gift.favorite ? "active" : ""}" onclick="toggleFavorite(${gift.id})">
                    ${gift.favorite ? "★" : "☆"}
                </button>
            </div>

            <div class="gift-card-icon">${getCategoryIcon(gift.category)}</div>

            <h3>${escapeHTML(gift.name)}</h3>

            <p class="gift-description">
                ${escapeHTML(gift.description || "A special Christmas wish!")}
            </p>

            <div class="gift-card-details">
                <span>₹${gift.price.toLocaleString("en-IN")}</span>
                <span class="priority-badge ${gift.priority}">
                    ${gift.priority} priority
                </span>
            </div>

            <div class="gift-card-actions">
                <button onclick="editGift(${gift.id})">✏️ Edit</button>
                <button onclick="deleteGift(${gift.id})">🗑️ Delete</button>
            </div>
        </article>
    `).join("");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getCategoryIcon(category) {
    const icons = {
        electronics: "💻",
        gaming: "🎮",
        fashion: "👕",
        books: "📚",
        other: "🎁"
    };

    return icons[category] || "🎁";
}

function editGift(id) {
    const gift = wishlist.find(item => item.id === id);

    if (gift) openModal(gift);
}

function deleteGift(id) {
    const confirmed = confirm("Are you sure you want to remove this Christmas wish?");

    if (!confirmed) return;

    wishlist = wishlist.filter(gift => gift.id !== id);

    saveData();
    renderWishlist();
    updateStats();
}

function toggleFavorite(id) {
    const gift = wishlist.find(item => item.id === id);

    if (!gift) return;

    gift.favorite = !gift.favorite;

    saveData();
    renderWishlist();
    updateStats();
}

function updateStats() {
    document.getElementById("total-gifts").textContent = wishlist.length;

    const favorites = wishlist.filter(gift => gift.favorite).length;

    document.getElementById("most-wanted").textContent = favorites;

    const total = wishlist.reduce((sum, gift) => sum + gift.price, 0);

    document.getElementById("total-budget").textContent =
        "₹" + total.toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    const score = wishlist.length === 0
        ? 100
        : Math.min(100, 70 + favorites * 10);

    const meter = document.getElementById("nice-meter-fill");
    const meterText = document.getElementById("nice-meter-text");

    if (meter) {
        meter.style.width = score + "%";
    }

    if (meterText) {
        meterText.textContent = score + "% Nice";
    }
}

function scrollToWishlist() {
    document.getElementById("wishlist").scrollIntoView({
        behavior: "smooth"
    });
}

function createSnowfall() {
    const container = document.getElementById("snow-container");

    for (let i = 0; i < 35; i++) {
        const snowflake = document.createElement("span");

        snowflake.textContent = "❄";
        snowflake.style.position = "absolute";
        snowflake.style.left = Math.random() * 100 + "%";
        snowflake.style.top = -20 + "px";
        snowflake.style.opacity = Math.random() * 0.5 + 0.2;
        snowflake.style.fontSize = Math.random() * 10 + 8 + "px";
        snowflake.style.animation = `snowfall ${Math.random() * 8 + 7}s linear ${Math.random() * 10}s infinite`;

        container.appendChild(snowflake);
    }
}

addGiftBtn.addEventListener("click", () => openModal());

searchInput.addEventListener("input", renderWishlist);

categoryFilter.addEventListener("change", renderWishlist);

sortSelect.addEventListener("change", renderWishlist);
const sendToSantaBtn = document.getElementById("send-to-santa-btn");
console.log("Santa button:", sendToSantaBtn);
function sendToSanta() {
    if (wishlist.length === 0) {
        alert("Your wishlist is empty! Add some gifts first. 🎁");
        return;
    }

    if (!window.jspdf) {
        alert("PDF library not loaded. Please check your internet connection and refresh.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const total = wishlist.reduce((sum, gift) => sum + Number(gift.price), 0);

    doc.setFillColor(7, 27, 23);
    doc.rect(0, 0, 210, 297, "F");

    doc.setTextColor(232, 201, 130);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(25);
    doc.text("SANTA'S WISHLIST", 105, 30, { align: "center" });

    doc.setFontSize(12);
    doc.setTextColor(248, 241, 223);
    doc.text("A Special Christmas Letter", 105, 40, { align: "center" });

    doc.setDrawColor(232, 201, 130);
    doc.line(25, 50, 185, 50);

    doc.setFontSize(12);
    doc.text("Dear Santa Claus,", 25, 65);
    doc.text("I hope you are having a wonderful Christmas!", 25, 75);
    doc.text("Here is my Christmas wishlist:", 25, 85);

    let y = 105;

    wishlist.forEach((gift, index) => {
        if (y > 245) {
            doc.addPage();
            doc.setFillColor(7, 27, 23);
            doc.rect(0, 0, 210, 297, "F");
            y = 25;
        }

        doc.setFillColor(16, 51, 42);
        doc.roundedRect(20, y - 8, 170, 32, 3, 3, "F");

        doc.setTextColor(232, 201, 130);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text(`${index + 1}. ${gift.name}`, 27, y);

        doc.setTextColor(248, 241, 223);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text(`Category: ${gift.category}  |  Priority: ${gift.priority}`, 27, y + 8);
        doc.text(`Price: INR ${Number(gift.price).toLocaleString("en-IN")}`, 27, y + 16);

        y += 40;
    });

    if (y > 250) {
        doc.addPage();
        doc.setFillColor(7, 27, 23);
        doc.rect(0, 0, 210, 297, "F");
        y = 35;
    }

    doc.setDrawColor(232, 201, 130);
    doc.line(25, y, 185, y);

    doc.setTextColor(232, 201, 130);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(`TOTAL GIFTS: ${wishlist.length}`, 25, y + 15);
    doc.text(`TOTAL BUDGET: INR ${total.toLocaleString("en-IN")}`, 25, y + 25);

    doc.setTextColor(248, 241, 223);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.text("Thank you, Santa!", 25, y + 45);
    doc.text("With Christmas wishes,", 25, y + 55);
    doc.text("Your Friend", 25, y + 65);

    doc.setTextColor(232, 201, 130);
    doc.setFont("helvetica", "bold");
    doc.text("MERRY CHRISTMAS!", 105, 275, { align: "center" });

    doc.save("My-Christmas-Wishlist.pdf");

    const confirmation = document.createElement("div");
    confirmation.className = "santa-confirmation";
    confirmation.innerHTML = `
        <div class="confirmation-card">
            <div class="confirmation-icon">🎅🎄</div>
            <h2>Your Letter Is Ready!</h2>
            <p>Your Christmas wishlist has been turned into a beautiful PDF!</p>
            <p><strong>${wishlist.length} gifts</strong> are on Santa's list. 🎁</p>
            <button class="confirmation-close">Wonderful!</button>
        </div>
    `;

    document.body.appendChild(confirmation);
    requestAnimationFrame(() => confirmation.classList.add("active"));

    confirmation.querySelector(".confirmation-close").addEventListener("click", () => confirmation.remove());

    confirmation.addEventListener("click", event => {
        if (event.target === confirmation) confirmation.remove();
    });
}
if (sendToSantaBtn) {
    sendToSantaBtn.addEventListener("click", sendToSanta);
}
const christmasMusic = document.getElementById("christmas-music");
const musicToggle = document.getElementById("music-toggle");
const musicLabel = document.getElementById("music-label");

musicToggle.addEventListener("click", async () => {
    if (christmasMusic.paused) {
        try {
            await christmasMusic.play();
            musicToggle.textContent = "Ⅱ";
            musicLabel.textContent = "Now Playing";
        } catch (error) {
            musicLabel.textContent = "Music unavailable";
        }
    } else {
        christmasMusic.pause();
        musicToggle.textContent = "♫";
        musicLabel.textContent = "Christmas Music";
    }
});