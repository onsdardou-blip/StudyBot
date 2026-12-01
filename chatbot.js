const API_KEY = "mon-cle";
const URL="https://openrouter.ai/api/v1/chat/completions";
const MODEL="openrouter/free";
const chat=document.getElementById("chat");
const questions=document.getElementById("questions");
const suggestionsBox=document.getElementById("suggestions");
const btnReset=document.getElementById("btn-reset");
const btnTheme=document.getElementById("btn-theme");
const boutonsModes=document.querySelectorAll(".mode");
let historique=[],modeActuel="debutant",theme="light";
const MODES={
debutant:"Explique simplement avec des exemples faciles et des analogies.",
avance:"Donne des explications techniques, les bonnes pratiques et les pièges courants.",
quiz:"Pose UNE seule question QCM avec A, B, C. Attends la réponse, corrige-la et explique brièvement avant de proposer la question suivante."
};
const SUGGESTIONS={
debutant:["C'est quoi le HTML ?","Différence entre class et id ?","Comment centrer une div ?","C'est quoi le DOM ?"],
avance:["Explique les closures en JavaScript","Flexbox ou Grid ?","C'est quoi l'event delegation ?","Comment fonctionne async/await ?"],
quiz:["Commence un quiz HTML","Commence un quiz CSS","Commence un quiz JavaScript"]
};
const ACCUEIL="Salut 👋 Je suis **StudyBot**. Pose-moi une question sur **HTML, CSS ou JavaScript** !";
questions.innerHTML=`<form id="chat-form"><input type="text" id="user-input" placeholder="Pose ta question sur HTML, CSS ou JavaScript..." autocomplete="off" required><button type="submit">Envoyer</button></form>`;
const form=document.getElementById("chat-form");
const input=document.getElementById("user-input");
const bouton=form.querySelector("button");

function sauvegarder(){
try{localStorage.setItem("studybot",JSON.stringify({historique,modeActuel,theme}));}
catch(error){console.warn("Sauvegarde impossible",error);}
}

function charger(){
try{
const data=JSON.parse(localStorage.getItem("studybot"));
if(data){historique=data.historique||[];modeActuel=data.modeActuel||"debutant";theme=data.theme||"light";}
}catch(error){console.warn("Chargement impossible",error);}
}

function ajouterMessage(texte,type){
const div=document.createElement("div");
div.className="message "+type;
if(type==="bot"){div.innerHTML=DOMPurify.sanitize(marked.parse(texte));ajouterBoutonsCopier(div);}
else{div.textContent=texte;}
chat.appendChild(div);
chat.scrollTop=chat.scrollHeight;
return div;
}

function ajouterBoutonsCopier(div){
div.querySelectorAll("pre").forEach(pre=>{
const code=pre.innerText;
const btn=document.createElement("button");
btn.className="btn-copier";
btn.textContent="Copier";
btn.onclick=async()=>{
try{await navigator.clipboard.writeText(code);btn.textContent="Copié ✓";}
catch(error){btn.textContent="Erreur";}
setTimeout(()=>btn.textContent="Copier",1500);
};
pre.appendChild(btn);
});
}

function ajouterChargement(){
const div=document.createElement("div");
div.className="message bot";
div.innerHTML=`<div class="points"><span></span><span></span><span></span></div>`;
chat.appendChild(div);
chat.scrollTop=chat.scrollHeight;
return div;
}

function afficherConversation(){
chat.innerHTML="";
ajouterMessage(ACCUEIL,"bot");
historique.forEach(msg=>ajouterMessage(msg.parts[0].text,msg.role==="user"?"user":"bot"));
}

function afficherSuggestions(){
suggestionsBox.innerHTML="";
SUGGESTIONS[modeActuel].forEach(texte=>{
const btn=document.createElement("button");
btn.className="chip";
btn.textContent=texte;
btn.onclick=()=>{if(!input.disabled)envoyerTexte(texte);};
suggestionsBox.appendChild(btn);
});
}

function afficherMode(){
boutonsModes.forEach(btn=>btn.classList.toggle("actif",btn.dataset.mode===modeActuel));
afficherSuggestions();
}

boutonsModes.forEach(btn=>{
btn.onclick=()=>{
modeActuel=btn.dataset.mode;
afficherMode();
sauvegarder();
input.focus();
};
});

function appliquerTheme(){
document.documentElement.setAttribute("data-theme",theme);
btnTheme.textContent=theme==="dark"?"☀️":"🌙";
}

btnTheme.onclick=()=>{
theme=theme==="dark"?"light":"dark";
appliquerTheme();
sauvegarder();
};

btnReset.onclick=()=>{
historique=[];
sauvegarder();
afficherConversation();
};

function creerSystemPrompt(){
return `Tu es StudyBot, un assistant intelligent spécialisé en développement web.
Tes domaines sont HTML, CSS, JavaScript, DOM, Formulaires et Responsive Design.
1. Réponds uniquement aux questions liées au développement web.
2. Si la question n'est pas liée à HTML, CSS ou JavaScript, réponds exactement : "Désolé, je réponds uniquement aux questions sur HTML, CSS et JavaScript."
3. Réponds dans la langue utilisée par l'utilisateur.
4. Explique les notions étape par étape.
5. Donne des exemples de code si nécessaire.
6. Garde le contexte de la conversation.
7. Ne change jamais de spécialité.
8. Réponds de façon courte et claire.
${MODES[modeActuel]}`;
}

async function envoyerTexte(question){
question=question.trim();
if(!question||bouton.disabled)return;
ajouterMessage(question,"user");
input.value="";
bouton.disabled=true;
input.disabled=true;
const chargement=ajouterChargement();
try{
const response=await fetch(URL,{
method:"POST",
headers:{"Content-Type":"application/json","Authorization":`Bearer ${API_KEY}`},
body:JSON.stringify({
model:MODEL,
messages:[
{role:"system",content:creerSystemPrompt()},
...historique.slice(-20).map(m=>({role:m.role==="model"?"assistant":"user",content:m.parts[0].text})),
{role:"user",content:question}
],
temperature:0.3,
max_tokens:1500
})
});
const data=await response.json();
if(!response.ok)throw new Error(data.error?.message||"Erreur API");
const reponse=data.choices[0].message.content;
historique.push(
{role:"user",parts:[{text:question}]},
{role:"model",parts:[{text:reponse}]}
);
chargement.remove();
ajouterMessage(reponse,"bot");
sauvegarder();
}catch(error){
chargement.remove();
ajouterMessage("Erreur : "+error.message,"bot");
console.error(error);
}finally{
bouton.disabled=false;
input.disabled=false;
input.focus();
}
}

form.addEventListener("submit",e=>{
e.preventDefault();
envoyerTexte(input.value);
});

charger();
appliquerTheme();
afficherMode();
afficherConversation();