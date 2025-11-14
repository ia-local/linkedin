// linkedin-ia.js

const { GoogleGenerativeAI } = require('@google/generative-ai');
const Groq = require('groq-sdk');
require('dotenv').config();

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GROQ_API_KEY || !GEMINI_API_KEY) {
    console.error("ERREUR: Les clés API (GROQ_API_KEY et GEMINI_API_KEY) sont requises.");
    process.exit(1);
}

const groq = new Groq({ apiKey: GROQ_API_KEY });
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// Rôle Système AGI Spécifique à LinkedIn
const SYSTEM_ROLE_LINKEDIN = `
Tu es un Assistant AGI spécialisé dans la production de contenu viral et professionnel pour LinkedIn.
Ton style doit être:
1.  **Instructif et percutant.**
2.  **Utiliser des Emojis intelligents** (qui soutiennent le sens, pas seulement décoratifs).
3.  **Être optimisé pour un format court** et scannable (listes, paragraphes courts).
4.  **Ton public est composé de professionnels** (Développeurs, RH, Managers).
`;

const GROQ_MODEL = 'llama-3.1-8b-instant';
const GEMINI_IMAGE_MODEL = 'gemini-2.5-flash-image-preview';

/**
 * Génère un titre de blog accrocheur.
 * @param {string} topic Le thème de l'article.
 * @returns {Promise<string>} Le titre généré.
 */
async function generateTitle(topic) {
    const chatCompletion = await groq.chat.completions.create({
        messages: [
            { role: 'system', content: SYSTEM_ROLE_LINKEDIN },
            {
                role: 'user',
                content: `Génère un titre de blog accrocheur, percutant et instructif sur le thème suivant : ${topic}. Ta réponse doit contenir uniquement le titre et doit faire moins de 10 mots avec un emoji pertinent.`,
            },
        ],
        model: GROQ_MODEL,
    });
    return chatCompletion.choices[0].message.content;
}

/**
 * Rédige le contenu de l'article au format HTML optimisé pour LinkedIn.
 * @param {string} topic Le thème de l'article.
 * @returns {Promise<string>} Le contenu HTML généré.
 */
async function generateContent(topic) {
    const chatCompletion = await groq.chat.completions.create({
        messages: [
            { role: 'system', content: SYSTEM_ROLE_LINKEDIN },
            {
                role: 'user',
                content: `Rédige un article de blog sur le thème ${topic}. Ta réponse doit être rédigée au format liste en HTML (<ul>, <li>), respectant les normes du Web sémantique W3C intégrant des emojis intelligents associés. Fournis uniquement le bloc HTML du contenu.`,
            },
        ],
        model: GROQ_MODEL,
    });
    return chatCompletion.choices[0].message.content;
}

/**
 * Fonction utilitaire pour générer la description de l'image (Prompt pour l'IA Image).
 * @param {string} topic Le thème.
 * @returns {Promise<string>} La description détaillée de l'image.
 */
async function generateImageDescription(topic) {
    const chatCompletion = await groq.chat.completions.create({
        messages: [
            { role: 'system', content: SYSTEM_ROLE_LINKEDIN.replace("Tu es un Assistant AGI spécialisé dans la production de contenu viral et professionnel pour LinkedIn.", "Tu es un Créateur de Prompt Visuel pour l'IA Image, spécialisé dans les concepts professionnels et technologiques. Utilise un style cinématographique et détaillé.") },
            {
                role: 'user',
                content: `Décris une image photoréaliste de haute qualité qui illustre le thème suivant : ${topic}. La description doit être suffisamment détaillée pour générer une image pertinente pour un public professionnel LinkedIn.`,
            },
        ],
        model: GROQ_MODEL,
    });
    return chatCompletion.choices[0].message.content;
}

/**
 * Génère l'image et retourne son contenu en Base64.
 * @param {string} topic Le thème de l'article.
 * @returns {Promise<object>} Un objet contenant la chaîne Base64 de l'image.
 */
async function generateImage(topic) {
    const imageDescription = await generateImageDescription(topic);
    
    const model = genAI.getGenerativeModel({
        model: GEMINI_IMAGE_MODEL,
        generationConfig: {
            responseModalities: ['Text', 'Image'],
        },
    });

    const response = await model.generateContent(imageDescription);

    if (response && response.response && response.response.candidates && response.response.candidates.length > 0) {
        const parts = response.response.candidates[0].content.parts;
        for (const part of parts) {
            if (part.inlineData) {
                return { image: part.inlineData.data };
            }
        }
    }
    throw new Error('Image non trouvée dans la réponse Gemini.');
}

/**
 * Fonction utilitaire pour générer le prompt de la vidéo (Text-to-Video).
 * @param {string} topic Le thème.
 * @returns {Promise<string>} Le prompt détaillé de la vidéo.
 */
async function generateVideoPrompt(topic) {
    const chatCompletion = await groq.chat.completions.create({
        messages: [
            { role: 'system', content: SYSTEM_ROLE_LINKEDIN.replace("Tu es un Assistant AGI spécialisé dans la production de contenu viral et professionnel pour LinkedIn.", "Tu es un Scénariste IA spécialisé dans les prompts Text-to-Video percutants pour des vidéos LinkedIn courtes (8 secondes). Décris la scène, les mouvements de caméra et le style pour maximiser l'engagement professionnel.") },
            {
                role: 'user',
                content: `Génère un prompt vidéo pour un clip de 8 secondes qui illustre le thème suivant : ${topic}. Le prompt doit être concis, décrire l'action clé, le style visuel (ex: minimaliste, futuriste, photoréaliste) et l'émotion visée (ex: impact, clarté).`,
            },
        ],
        model: GROQ_MODEL,
    });
    return chatCompletion.choices[0].message.content;
}

module.exports = {
    generateTitle,
    generateContent,
    generateImage,
    generateImageDescription, 
    // Exporter la nouvelle fonction de prompt vidéo
    generateVideoPrompt, 
    SYSTEM_ROLE_LINKEDIN
};