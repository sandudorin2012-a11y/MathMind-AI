
const problemInput = document.getElementById("problem");
const solveBtn = document.getElementById("solveBtn");
const clearBtn = document.getElementById("clearBtn");
const result = document.getElementById("result");
const answer = document.getElementById("answer");
const stepsContainer = document.getElementById("steps");
const errorBox = document.getElementById("error");
const historyContainer = document.getElementById("history");
const clearHistoryBtn = document.getElementById("clearHistory");

let history = [];

try {
  const saved = JSON.parse(localStorage.getItem("mathmind-history") || "[]");
  history = Array.isArray(saved) ? saved.slice(0, 8) : [];
} catch {
  history = [];
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return String(value);

  if (Math.abs(value) < 1e-10) return "0";

  return Number(value.toPrecision(10)).toString();
}

function addStep(text) {
  const div = document.createElement("div");
  div.className = "step";

  const number = document.createElement("span");
  number.className = "step-number";
  number.textContent = stepsContainer.children.length + 1;

  const content = document.createElement("span");
  content.textContent = text;

  div.append(number, content);
  stepsContainer.appendChild(div);
}

function showError(message) {
  errorBox.textContent = message;
  result.classList.add("hidden");
}

function validateExpression(expression) {
  if (!expression.trim()) {
    throw new Error("Please enter a mathematical problem.");
  }

  if (expression.length > 180) {
    throw new Error("Your problem is too long. Please shorten it.");
  }

  // Only allow common mathematical characters.
  if (!/^[0-9a-zA-Z+\-*/^().,\s=]+$/.test(expression)) {
    throw new Error("Please use valid mathematical symbols.");
  }

  if (/[a-wyzA-WYZ]/.test(expression.replace(/\b(?:pi|sqrt|sin|cos|tan|log|ln|abs|round|floor|ceil|e)\b/gi, ""))) {
    throw new Error("Unsupported variable or mathematical function.");
  }

  if (/\b(?:import|createUnit|evaluate|parse|simplify)\b/i.test(expression)) {
    throw new Error("That expression is not supported.");
  }
}

function evaluateAt(expression, x) {
  const value = math.evaluate(expression, { x });

  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Could not calculate this expression.");
  }

  return value;
}

function solveArithmetic(expression) {
  const value = math.evaluate(expression);

  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Please enter a valid numerical expression.");
  }

  const rounded = formatNumber(value);

  addStep("Start with the expression: " + expression);
  addStep("Apply the mathematical operations using the correct order of operations.");
  addStep("Calculate the expression to obtain " + rounded + ".");

  return rounded;
}

function solveEquation(expression) {
  const parts = expression.split("=");

  if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
    throw new Error("Please enter an equation with exactly one equals sign.");
  }

  const left = parts[0].trim();
  const right = parts[1].trim();

  // Convert the equation to f(x) = left - right = 0.
  const combined = `(${left})-(${right})`;

  // Check the equation at several points to identify
  // a polynomial of degree at most two.
  const f0 = evaluateAt(combined, 0);
  const f1 = evaluateAt(combined, 1);
  const fm1 = evaluateAt(combined, -1);
  const f2 = evaluateAt(combined, 2);

  const u = f1 - f0;
  const v = fm1 - f0;

  const a = (u + v) / 2;
  const b = (u - v) / 2;
  const c = f0;

  const predicted = 4 * a + 2 * b + c;
  const tolerance = 1e-8 * Math.max(1, Math.abs(f2));

  if (Math.abs(f2 - predicted) > tolerance) {
    throw new Error(
      "This solver currently supports linear and quadratic polynomial equations only."
    );
  }

  addStep("Original equation: " + left + " = " + right);
  addStep("Move everything to the left side so the equation equals zero.");

  if (Math.abs(a) < 1e-10 && Math.abs(b) < 1e-10) {
    if (Math.abs(c) < 1e-10) {
      addStep("Both sides are equal for every value of x.");
      return "All real numbers";
    }

    addStep("The equation reduces to " + formatNumber(c) + " = 0.");
    return "No solution";
  }

  if (Math.abs(a) < 1e-10) {
    addStep(
      "The equation is linear: " +
      formatNumber(b) + "x + " + formatNumber(c) + " = 0."
    );

    addStep("Subtract " + formatNumber(c) + " from both sides.");

    addStep(
      "Divide both sides by " + formatNumber(b) + "."
    );

    const x = -c / b;
    addStep("Therefore, x = " + formatNumber(x) + ".");

    return "x = " + formatNumber(x);
  }

  addStep(
    "The equation is quadratic: " +
    formatNumber(a) + "x² + " +
    formatNumber(b) + "x + " +
    formatNumber(c) + " = 0."
  );

  addStep("Identify the coefficients: a = " +
    formatNumber(a) + ", b = " +
    formatNumber(b) + ", c = " +
    formatNumber(c) + ".");

  addStep("Use the quadratic formula: x = (-b ± √(b² - 4ac)) / 2a.");

  const discriminant = b * b - 4 * a * c;

  addStep(
    "Calculate the discriminant: b² - 4ac = " +
    formatNumber(discriminant) + "."
  );

  if (discriminant < -1e-10) {
    addStep("The discriminant is negative, so there are no real solutions.");
    const real = -b / (2 * a);
    const imaginary = Math.sqrt(-discriminant) / Math.abs(2 * a);

    return "x = " + formatNumber(real) +
      " ± " + formatNumber(imaginary) + "i";
  }

  if (Math.abs(discriminant) <= 1e-10) {
    const x = -b / (2 * a);
    addStep("The discriminant is zero, so there is one repeated real solution.");
    addStep("Therefore, x = " + formatNumber(x) + ".");

    return "x = " + formatNumber(x);
  }

  const root = Math.sqrt(discriminant);
  const x1 = (-b + root) / (2 * a);
  const x2 = (-b - root) / (2 * a);

  addStep("Calculate both square-root possibilities.");
  addStep("The first solution is x = " + formatNumber(x1) + ".");
  addStep("The second solution is x = " + formatNumber(x2) + ".");

  return "x = " + formatNumber(x1) +
    " or x = " + formatNumber(x2);
}

function saveHistory(problem, solution) {
  history.unshift({ problem, solution });
  history = history.slice(0, 8);

  try {
    localStorage.setItem("mathmind-history", JSON.stringify(history));
  } catch {
    // The solver still works if browser storage is unavailable.
  }

  renderHistory();
}

function renderHistory() {
  historyContainer.replaceChildren();

  if (history.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Your calculations will appear here.";
    historyContainer.appendChild(empty);
    return;
  }

  history.forEach(item => {
    const row = document.createElement("div");
    row.className = "history-item";

    const question = document.createElement("span");
    question.className = "history-problem";
    question.textContent = item.problem;

    const solution = document.createElement("span");
    solution.className = "history-answer";
    solution.textContent = item.solution;

    row.append(question, solution);
    historyContainer.appendChild(row);
  });
}

function solveProblem() {
  const expression = problemInput.value.trim();

  errorBox.textContent = "";
  stepsContainer.replaceChildren();

  try {
    validateExpression(expression);

    let solution;

    if (expression.includes("=")) {
      solution = solveEquation(expression);
    } else if (/\bx\b/i.test(expression)) {
      throw new Error("For algebra, please enter an equation containing =.");
    } else {
      solution = solveArithmetic(expression);
    }

    answer.textContent = solution;
    result.classList.remove("hidden");

    saveHistory(expression, solution);

    result.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });

  } catch (error) {
    showError(error.message || "Something went wrong. Check your expression.");
  }
}

solveBtn.addEventListener("click", solveProblem);

problemInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    solveProblem();
  }
});

clearBtn.addEventListener("click", () => {
  problemInput.value = "";
  errorBox.textContent = "";
  result.classList.add("hidden");
  stepsContainer.replaceChildren();
  problemInput.focus();
});

document.querySelectorAll(".example").forEach(button => {
  button.addEventListener("click", () => {
    problemInput.value = button.dataset.problem;
    solveProblem();
  });
});

clearHistoryBtn.addEventListener("click", () => {
  history = [];

  try {
    localStorage.removeItem("mathmind-history");
  } catch {}

  renderHistory();
});

renderHistory();
