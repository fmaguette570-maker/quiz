// --- Variables globales ---
let questions = [];
let currentIndex = -1;
let score = 0;
let totalQuestions = 10;
let timePerQuestion = 20;
let remainingTime = 0;
let timer = null;
const STORAGE_KEY = "yoonu_quiz_best_score";

// --- Sélection des éléments HTML ---
const startBtn = document.getElementById("startBtn");
const questionText = document.getElementById("questionText");
const answersContainer = document.getElementById("answersContainer");
const qcountLabel = document.getElementById("qcount");
const categoryLabel = document.getElementById("categoryLabel");
const progressBar = document.getElementById("progressBar");
const scoreLabel = document.getElementById("scoreLabel");
const bestLabel = document.getElementById("bestLabel");
const finalResult = document.getElementById("finalResult");
const timerEl = document.getElementById("timer");
const feedback = document.getElementById("feedback");
const nextBtn = document.getElementById("nextBtn");
const skipBtn = document.getElementById("skipBtn");
const categorySelect = document.getElementById("categorySelect");
const difficultySelect = document.getElementById("difficultySelect");
const amountSelect = document.getElementById("amountSelect");
const timeButtons = document.querySelectorAll("button[data-time]");
const noTimerBtn = document.getElementById("noTimerBtn");
const autoNextCheckbox = document.getElementById("autoNext");

// --- Fonctions utilitaires ---
function decodeHtml(str){
  const txt = document.createElement("textarea");
  txt.innerHTML = str;
  return txt.value;
}
function shuffle(arr){
  for(let i=arr.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}
function loadBest(){
  return parseInt(localStorage.getItem(STORAGE_KEY)||"0",10);
}
function saveBest(v){
  localStorage.setItem(STORAGE_KEY,String(v));
}
bestLabel.textContent="Meilleur: "+loadBest();

// --- Charger les questions depuis l’API ---
async function fetchQuestions(amount,category,difficulty){
  const url = `https://opentdb.com/api.php?amount=${amount}&type=multiple`
    + (category?`&category=${category}`:"")
    + (difficulty?`&difficulty=${difficulty}`:"");
  const res = await fetch(url);
  const data = await res.json();
  return data.results.map(q=>({
    question:decodeHtml(q.question),
    correct:decodeHtml(q.correct_answer),
    answers:shuffle([decodeHtml(q.correct_answer),...q.incorrect_answers.map(decodeHtml)]),
    category:q.category,
    difficulty:q.difficulty
  }));
}

// --- Lancer le quiz ---
async function startQuiz(){
  startBtn.disabled=true;
  startBtn.textContent="Chargement...";
  score=0; currentIndex=-1;
  totalQuestions=parseInt(amountSelect.value);
  scoreLabel.textContent="Score: 0";
  finalResult.innerHTML="<div class='small'>Quiz en cours...</div>";

  try{
    questions=await fetchQuestions(totalQuestions,categorySelect.value,difficultySelect.value);
    startBtn.textContent="Relancer";
    startBtn.disabled=false;
    nextQuestion();
  }catch(e){
    alert("Erreur lors du chargement des questions");
    startBtn.textContent="Démarrer";
    startBtn.disabled=false;
  }
}

// --- Afficher une question ---
function renderQuestion(i){
  const q=questions[i];
  questionText.textContent=q.question;
  categoryLabel.textContent=`${q.category} — ${q.difficulty}`;
  qcountLabel.textContent=`Question ${i+1}/${totalQuestions}`;
  answersContainer.innerHTML="";
  q.answers.forEach(ans=>{
    const div=document.createElement("div");
    div.className="answer";
    div.textContent=ans;
    div.onclick=()=>selectAnswer(div,ans,q.correct);
    answersContainer.appendChild(div);
  });
  nextBtn.disabled=true;
  feedback.textContent="";
  progressBar.style.width=`${(i/totalQuestions)*100}%`;
  startTimer();
}

// --- Sélection de réponse ---
function selectAnswer(el,ans,correct){
  clearInterval(timer);
  const answers=[...document.querySelectorAll(".answer")];
  answers.forEach(a=>a.style.pointerEvents="none");
  if(ans===correct){
    el.classList.add("correct");
    feedback.textContent="✅ Correct";
    score++;
  }else{
    el.classList.add("wrong");
    answers.find(a=>a.textContent===correct)?.classList.add("correct");
    feedback.textContent="❌ Mauvaise réponse";
  }
  scoreLabel.textContent="Score: "+score;
  nextBtn.disabled=false;
}

// --- Question suivante ---
function nextQuestion(){
  currentIndex++;
  if(currentIndex>=totalQuestions){finishQuiz();return;}
  renderQuestion(currentIndex);
}

// --- Fin du quiz ---
function finishQuiz(){
  clearInterval(timer);
  questionText.textContent="Quiz terminé !";
  answersContainer.innerHTML="";
  qcountLabel.textContent=`Terminé ${totalQuestions}/${totalQuestions}`;
  progressBar.style.width="100%";
  finalResult.innerHTML=`<div style="font-size:18px;font-weight:700">${score}/${totalQuestions}</div>`;
  const best=loadBest();
  if(score>best){saveBest(score);bestLabel.textContent="Meilleur: "+score;}
  nextBtn.disabled=true;
  skipBtn.disabled=true;
}

// --- Timer ---
function startTimer(){
  clearInterval(timer);
  if(timePerQuestion<=0){timerEl.textContent="--";return;}
  remainingTime=timePerQuestion;
  timerEl.textContent=remainingTime+"s";
  timer=setInterval(()=>{
    remainingTime--;
    timerEl.textContent=remainingTime+"s";
    if(remainingTime<=0){
      clearInterval(timer);
      feedback.textContent="⏱ Temps écoulé !";
      if(autoNextCheckbox.checked) setTimeout(nextQuestion,800);
      nextBtn.disabled=false;
    }
  },1000);
}

// --- Événements ---
startBtn.onclick=startQuiz;
nextBtn.onclick=nextQuestion;
skipBtn.onclick=()=>{feedback.textContent="Passé.";nextBtn.disabled=false;};

timeButtons.forEach(b=>{
  b.onclick=()=>{
    timePerQuestion=parseInt(b.dataset.time);
    timeButtons.forEach(btn=>btn.style.opacity="0.6");
    b.style.opacity="1";
    noTimerBtn.style.opacity="0.6";
  };
});
noTimerBtn.onclick=()=>{
  timePerQuestion=0;
  timeButtons.forEach(btn=>btn.style.opacity="0.6");
  noTimerBtn.style.opacity="1";
};
