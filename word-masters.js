// const { set } = require("date-fns");

const WORD_URL = "https://words.dev-apis.com/word-of-the-day";
const VALIDATE_URL = "https://words.dev-apis.com/validate-word";

function isLetter(letter) {
  return /^[a-zA-Z]$/.test(letter);
}

// console.log(isLetter("a")) TEST LOG

const tiles = Array.from({ length: 30 }, (_, i) =>
  document.getElementById(`letter-${i}`)
);

const spinner = document.getElementById("spinner");
const heading = document.getElementById("heading");
const message = document.getElementById("message")

let answer = ""
let currentGuess = ""
let currentRow = 0
let isLoading = false
let isGameOver = false


function setLoading(active) {
    isLoading = active
    if(spinner) {
        spinner.hidden = !active
    }
}

async function wordOfTheDay() {
    setLoading(true)
    try {
        const res = await fetch(`${WORD_URL}?random=1`)
        const data = await res.json()
        answer = String(data.word).toUpperCase()
    } catch (error) {
        console.log(error, "Failed to load")
    } finally {
        setLoading(false)
    }
}

function setTile(row, col, letter) {
  const index = row * 5 + col;
  tiles[index].textContent = letter;
}

function addLetter(letter) {
  if (currentGuess.length >= 5) {
    return;
  }
  const col = currentGuess.length;
  currentGuess += letter;
  setTile(currentRow, col, letter);
}

function removeLetter() {
  if (currentGuess.length === 0) {
    return;
}
  const col = currentGuess.length - 1;
  currentGuess = currentGuess.slice(0, -1);
  setTile(currentRow, col, "");
}

function flashInvalidRow(row) {
  for (let i = 0; i < 5; i++) {
    const tile = tiles[row * 5 + i];
    tile.classList.remove("invalid");
    void tile.offsetWidth;
    tile.classList.add("invalid");
  }
}

async function validateWord(wordUpper) {
  const res = await fetch(VALIDATE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word: wordUpper.toLowerCase() }),
  });
  const data = await res.json();
  return Boolean(data.validWord);
}

function scoreGuess(guessUpper, answerUpper) {
  const result = Array(5).fill("wrong");
  const counts = Object.create(null);

  for (let i = 0; i < 5; i++) {
    const g = guessUpper[i];
    const a = answerUpper[i];
    if (g === a) {
      result[i] = "correct";
    } else {
      counts[a] = (counts[a] ?? 0) + 1;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (result[i] === "correct") {
        continue;
    }
    const g = guessUpper[i];
    if ((counts[g] ?? 0) > 0) {
      result[i] = "close";
      counts[g] -= 1;
    }
  }

  return result;
}

function paintRow(row, classes) {
  for (let i = 0; i < 5; i++) {
    const tile = tiles[row * 5 + i];
    tile.classList.add(classes[i]);
  }
}

function setMessage(text, type) {
  if (!message) {
    return;
  }
  message.textContent = text;

  message.classList.remove("message--win", "message--lose");

  if (type === "win") message.classList.add("message--win");
  if (type === "lose") message.classList.add("message--lose");
}

function win() {
  isGameOver = true;
  if (heading) heading.classList.add("winner");
  setMessage("You win!", "win");
}

function lose() {
  isGameOver = true;
  setMessage(`You lose! The word was ${answer}`, "lose");
}

async function submitGuess() {
  if (isLoading || isGameOver) {
    return;
  }
  if (currentGuess.length !== 5) {
    return;
  }

  setLoading(true);
  try {
    const valid = await validateWord(currentGuess);
    if (!valid) {
      flashInvalidRow(currentRow);
      return;
    }

    const classes = scoreGuess(currentGuess, answer);
    paintRow(currentRow, classes);

    if (currentGuess === answer) {
      win();
      return;
    }

    currentRow += 1;
    currentGuess = "";

    if (currentRow === 6) {
      lose();
    }
  } finally {
    setLoading(false);
  }
}

document.addEventListener("keydown", (e) => {
  handleKey(e.key);
});

function handleKey(key) {
  if (isLoading || isGameOver) {
    return;
  }

  if (key === "Enter") {
    submitGuess();
    return;
  }

  if (key === "Backspace") {
    removeLetter();
    return;
  }

  if (isLetter(key)) {
    addLetter(key.toUpperCase());
  }
}

wordOfTheDay()