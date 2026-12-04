const STORAGE_KEY = "cartList";
const ONLY_DIGITS = /^\d+$/;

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

function readNumber(input) {
  return input.value.trim().replace(/^0+(?=\d)/, "");
}

function readProduct() {
  return {
    id: readNumber(idInput),
    name: nameInput.value.trim().replace(/\s+/g, " "),
    quantity: readNumber(quantityInput),
  };
}

function checkCode(id) {
  if (!id) return "Please enter a product code.";
  if (!ONLY_DIGITS.test(id)) return "Product code must contain only numbers.";
  return "";
}

function checkProduct(product) {
  if (!product.id || !product.name || !product.quantity) {
    return "All fields must be filled in. Fields cannot contain only spaces.";
  }
  if (!ONLY_DIGITS.test(product.id)) return "Product code must contain only numbers.";
  if (!ONLY_DIGITS.test(product.quantity)) return "Product quantity must be a whole number.";
  return "";
}

function showMessage(element, text, type = "error") {
  element.textContent = text;
  element.className = `message message--${type}`;
  element.hidden = false;

  clearTimeout(element.hideTimer);
  element.hideTimer = setTimeout(() => {
    element.hidden = true;
  }, 5000);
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

function resetProductForm() {
  productForm.reset();
  selectedId = null;
  render();
  idInput.focus();
}

function fillFormFromCode() {
  const product = findProduct(loadProducts(), readNumber(idInput));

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
}

function selectRow(row) {
  if (!row) return;
  idInput.value = row.dataset.id;
  fillFormFromCode();
  nameInput.focus();
}

productForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const product = readProduct();
  const error = checkProduct(product);
  if (error) return showMessage(productMessage, error);

  const products = loadProducts();
  if (findProduct(products, product.id)) {
    return showMessage(
      productMessage,
      `A product with code ${product.id} already exists, so it was not added. Use "Edit item" to change it.`
    );
  }

  products.push(product);
  saveProducts(products);
  resetProductForm();
  showMessage(productMessage, `Product "${product.name}" (code ${product.id}) was added.`, "success");
});

editBtn.addEventListener("click", () => {
  const product = readProduct();
  const error = checkProduct(product);
  if (error) return showMessage(productMessage, error);

  const products = loadProducts();
  const existing = findProduct(products, product.id);
  if (!existing) {
    return showMessage(
      productMessage,
      `There is no product with code ${product.id}. Use "Insert new" to add it.`
    );
  }

  existing.name = product.name;
  existing.quantity = product.quantity;
  saveProducts(products);
  resetProductForm();
  showMessage(productMessage, `Product with code ${product.id} was updated.`, "success");
});

deleteBtn.addEventListener("click", () => {
  const id = readNumber(idInput);
  const error = checkCode(id);
  if (error) return showMessage(productMessage, error);

  const products = loadProducts();
  const product = findProduct(products, id);
  if (!product) return showMessage(productMessage, `Product with code ${id} was not found.`);
  if (!confirm(`Delete "${product.name}" (code ${id})?`)) return;

  saveProducts(products.filter((item) => item.id !== id));
  resetProductForm();
  showMessage(productMessage, `Product "${product.name}" (code ${id}) was deleted.`, "success");
});

findForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const id = readNumber(findInput);
  const error = checkCode(id);
  if (error) return showMessage(cartMessage, error);

  const product = findProduct(loadProducts(), id);
  if (!product) return showMessage(cartMessage, `Product with code ${id} was not found.`);
  if (cartIds.includes(id)) {
    return showMessage(cartMessage, `"${product.name}" is already in the table.`, "info");
  }

  cartIds.push(id);
  findForm.reset();
  render();
  showMessage(cartMessage, `"${product.name}" was added to the table.`, "success");
});

idInput.addEventListener("input", fillFormFromCode);

productsBody.addEventListener("click", (event) => {
  selectRow(event.target.closest("tr"));
});

productsBody.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    selectRow(event.target.closest("tr"));
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) render();
});

render();
