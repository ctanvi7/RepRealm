const COMMANDS = {
  'en-IN': {
    ready: ['im ready', "i'm ready", 'i am ready', 'lets begin', "let's begin", 'start now'],
    wait: ['wait', 'hold on', 'not yet', 'give me a moment'],
    pause: ['pause', 'pause the game', 'pause adventure'],
    stop: ['stop', 'stop the workout', 'end session'],
    repeat: ['show me again', 'repeat the demonstration', 'demonstrate again'],\n    slow: ['slow the demonstration', 'slow down the demonstration', 'slower demo'],
    easier: ['give me an easier exercise', 'easier exercise', 'make it easier', 'seated option'],
    next: ['what should i do next', 'what next', 'show my objective'],
    break: ['i need a break', 'take a break', 'rest'],
    pain: ['pain', 'i feel pain', 'i feel dizzy', 'dizzy', 'i feel unwell'],
  },
  'hi-IN': {
    ready: ['मैं तैयार हूँ', 'मैं तैयार हूं', 'शुरू करें', 'चलो शुरू करें'],
    wait: ['रुको', 'थोड़ा रुकिए', 'अभी नहीं'],
    pause: ['रोकें', 'पॉज़', 'खेल रोकें'],
    stop: ['बंद करो', 'रोक दो', 'व्यायाम बंद करो'],
    repeat: ['फिर से दिखाओ', 'दोबारा दिखाओ'],\n    slow: ['धीरे दिखाओ', 'धीरे करें'],
    easier: ['आसान व्यायाम', 'आसान विकल्प', 'थोड़ा आसान करें'],
    next: ['अब क्या करना है', 'अगला क्या है'],
    break: ['मुझे आराम चाहिए', 'थोड़ा आराम', 'ब्रेक चाहिए'],
    pain: ['दर्द', 'चक्कर', 'मुझे चक्कर आ रहे हैं'],
  },
  'te-IN': {
    ready: ['నేను సిద్ధంగా ఉన్నాను', 'ప్రారంభించండి', 'మొదలుపెడదాం'],
    wait: ['ఆగండి', 'కొంచెం ఆగు', 'ఇంకా వద్దు'],
    pause: ['పాజ్ చేయండి', 'ఆట ఆపండి'],
    stop: ['ఆపండి', 'వ్యాయామం ఆపండి'],
    repeat: ['మళ్లీ చూపించండి', 'మరొకసారి చూపించండి'],\n    slow: ['నెమ్మదిగా చూపించండి', 'నెమ్మదిగా చేయండి'],
    easier: ['సులభమైన వ్యాయామం', 'సులభమైన ఎంపిక', 'ఇంకా సులభంగా'],
    next: ['తర్వాత ఏమి చేయాలి', 'తర్వాత ఏమిటి'],
    break: ['నాకు విరామం కావాలి', 'కొంచెం విశ్రాంతి'],
    pain: ['నొప్పి', 'తల తిరుగుతోంది', 'తల తిరగడం'],
  },
  'kn-IN': {
    ready: ['ನಾನು ಸಿದ್ಧನಿದ್ದೇನೆ', 'ನಾನು ಸಿದ್ಧವಾಗಿದ್ದೇನೆ', 'ಪ್ರಾರಂಭಿಸಿ', 'ಆರಂಭಿಸೋಣ'],
    wait: ['ನಿಲ್ಲಿ', 'ಸ್ವಲ್ಪ ಕಾಯಿರಿ', 'ಇನ್ನೂ ಬೇಡ'],
    pause: ['ವಿರಾಮ ನೀಡಿ', 'ಆಟ ನಿಲ್ಲಿಸಿ'],
    stop: ['ನಿಲ್ಲಿಸಿ', 'ವ್ಯಾಯಾಮ ನಿಲ್ಲಿಸಿ'],
    repeat: ['ಮತ್ತೆ ತೋರಿಸಿ', 'ಮತ್ತೊಮ್ಮೆ ತೋರಿಸಿ'],\n    slow: ['ನಿಧಾನವಾಗಿ ತೋರಿಸಿ', 'ನಿಧಾನವಾಗಿ ಮಾಡಿ'],
    easier: ['ಸುಲಭವಾದ ವ್ಯಾಯಾಮ', 'ಸುಲಭ ಆಯ್ಕೆ', 'ಇನ್ನೂ ಸುಲಭವಾಗಿ'],
    next: ['ಮುಂದೆ ಏನು ಮಾಡಬೇಕು', 'ಮುಂದೇನು'],
    break: ['ನನಗೆ ವಿರಾಮ ಬೇಕು', 'ಸ್ವಲ್ಪ ವಿಶ್ರಾಂತಿ ಬೇಕು'],
    pain: ['ನೋವು', 'ತಲೆ ಸುತ್ತುತ್ತಿದೆ', 'ತಲೆ ತಿರುಗುತ್ತಿದೆ'],
  },
};

export function matchVoiceCommand(text, language = 'en-IN') {
  const normalized = String(text || '').toLocaleLowerCase().replace(/[.,!?;:]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized) return null;
  const commands = COMMANDS[language] || COMMANDS['en-IN'];
  for (const [type, phrases] of Object.entries(commands)) {
    if (phrases.some((phrase) => normalized === phrase || normalized.includes(phrase))) return type;
  }
  return null;
}
