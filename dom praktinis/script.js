const STORAGE_KEY = "cartList";
const MESSAGE_TIMEOUT = 5000;
const DIGITS_ONLY = /^\d+$/;

const productForm = document.getElementById("product-form");
const idInput = document.getElementById("product-id");
const nameInput = document.getElementById("product-name");
const quantityInput = document.getElementById("product-quantity");
const editBtn = document.getElementById("edit-btn");
const deleteBtn = document.getElementById("delete-btn");
const productMessage = document.getElementById("product-message");
const productsBody = document.getElementById("products-body");
const productsEmpty = document.getElementById("products-empty");

const findForm = document.getElementById("find-form");
const findInput = document.getElementById("find-id");
const cartMessage = document.getElementById("cart-message");
const cartBody = document.getElementById("cart-body");
const cartEmpty = document.getElementById("cart-empty");

let cartIds = [];
let selectedId = null;

function loadProducts() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveProducts(products) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function findProduct(products, id) {
  return products.find((product) => product.id === id);
}

function normalizeNumber(value) {
  return value.trim().replace(/^0+(?=\d)/, "");
}

function readCode(input) {
  const raw = input.value.trim();
  if (!raw) {
    return { error: "Please enter a product code." };
  }
  if (!DIGITS_ONLY.test(raw)) {
    return { error: "Product code must contain only numbers." };
  }
  return { id: normalizeNumber(raw) };
}

function readProductForm() {
  const id = idInput.value.trim();
  const name = nameInput.value.trim();
  const quantity = quantityInput.value.trim();

  if (!id || !name || !quantity) {
    return { error: "All fields must be filled in. Fields cannot contain only spaces." };
  }
  if (!DIGITS_ONLY.test(id)) {
    return { error: "Product code must contain only numbers." };
  }
  if (!DIGITS_ONLY.test(quantity)) {
    return { error: "Product quantity must be a whole number." };
  }

  return {
    product: {
      id: normalizeNumber(id),
      name: name.replace(/\s+/g, " "),
      quantity: normalizeNumber(quantity),
    },
  };
}

const messageTimers = new Map();

function showMessage(element, text, type) {
  element.textContent = text;
  element.className = `message message--${type}`;
  element.hidden = false;

  clearTimeout(messageTimers.get(element));
  messageTimers.set(
    element,
    setTimeout(() => {
      element.hidden = true;
    }, MESSAGE_TIMEOUT)
  );
}

function createRow(product, selectable) {
  const row = document.createElement("tr");
  row.dataset.id = product.id;

  for (const value of [product.id, product.name, product.quantity]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(cell);
  }

  if (selectable) {
    row.tabIndex = 0;
    row.title = "Click to edit this product";
    row.classList.add("selectable");
    row.classList.toggle("selected", product.id === selectedId);
  }

  return row;
}

function render() {
  const products = loadProducts();

  cartIds = cartIds.filter((id) => findProduct(products, id));
  const cartProducts = cartIds.map((id) => findProduct(products, id));

  productsBody.replaceChildren(...products.map((product) => createRow(product, true)));
  cartBody.replaceChildren(...cartProducts.map((product) => createRow(product, false)));

  productsEmpty.hidden = products.length > 0;
  cartEmpty.hidden = cartProducts.length > 0;
}

function fillForm(product) {
  idInput.value = product.id;
  nameInput.value = product.name;
  quantityInput.value = product.quantity;
  selectedId = product.id;
}

function resetProductForm() {
  productForm.reset();
  selectedId = null;
  idInput.focus();
}

productForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const { product, error } = readProductForm();
  if (error) {
    showMessage(productMessage, error, "error");
    return;
  }

  const products = loadProducts();
  if (findProduct(products, product.id)) {
    showMessage(
      productMessage,
      `A product with code ${product.id} already exists, so it was not added. Use "Edit item" to change it.`,
      "error"
    );
    return;
  }

  products.push(product);
  saveProducts(products);
  resetProductForm();
  render();
  showMessage(productMessage, `Product "${product.name}" (code ${product.id}) was added.`, "success");
});

editBtn.addEventListener("click", () => {
  const { product, error } = readProductForm();
  if (error) {
    showMessage(productMessage, error, "error");
    return;
  }

  const products = loadProducts();
  const existing = findProduct(products, product.id);
  if (!existing) {
    showMessage(
      productMessage,
      `There is no product with code ${product.id}. Use "Insert new" to add it.`,
      "error"
    );
    return;
  }

  existing.name = product.name;
  existing.quantity = product.quantity;
  saveProducts(products);
  resetProductForm();
  render();
  showMessage(productMessage, `Product with code ${product.id} was updated.`, "success");
});

deleteBtn.addEventListener("click", () => {
  const { id, error } = readCode(idInput);
  if (error) {
    showMessage(productMessage, error, "error");
    return;
  }

  const products = loadProducts();
  const product = findProduct(products, id);
  if (!product) {
    showMessage(productMessage, `Product with code ${id} was not found.`, "error");
    return;
  }

  if (!confirm(`Delete "${product.name}" (code ${id})?`)) {
    return;
  }

  saveProducts(products.filter((item) => item.id !== id));
  resetProductForm();
  render();
  showMessage(productMessage, `Product "${product.name}" (code ${id}) was deleted.`, "success");
});

idInput.addEventListener("input", () => {
  const raw = idInput.value.trim();
  const product = DIGITS_ONLY.test(raw)
    ? findProduct(loadProducts(), normalizeNumber(raw))
    : undefined;

  if (product) {
    nameInput.value = product.name;
    quantityInput.value = product.quantity;
    selectedId = product.id;
  } else if (selectedId !== null) {
    nameInput.value = "";
    quantityInput.value = "";
    selectedId = null;
  }

  render();
});

function selectRow(row) {
  const product = findProduct(loadProducts(), row.dataset.id);
  if (!product) return;

  fillForm(product);
  render();
  nameInput.focus();
}

productsBody.addEventListener("click", (event) => {
  const row = event.target.closest("tr");
  if (row) selectRow(row);
});

productsBody.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const row = event.target.closest("tr");
  if (!row) return;
  event.preventDefault();
  selectRow(row);
});

findForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const { id, error } = readCode(findInput);
  if (error) {
    showMessage(cartMessage, error, "error");
    return;
  }

  const product = findProduct(loadProducts(), id);
  if (!product) {
    showMessage(cartMessage, `Product with code ${id} was not found.`, "error");
    return;
  }

  if (cartIds.includes(id)) {
    showMessage(cartMessage, `"${product.name}" is already in the table.`, "info");
    return;
  }

  cartIds.push(id);
  findForm.reset();
  render();
  showMessage(cartMessage, `"${product.name}" was added to the table.`, "success");
});

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) render();
});

render();
