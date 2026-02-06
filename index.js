
const API_KEY = ''d91f1b0cfea2c64510d8b5c0491c4c1f''; 

// Variables DOM
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const themeBtn = document.getElementById('theme-btn');
const cityName = document.getElementById('city-name');
const currentDate = document.getElementById('current-date');
const temperature = document.getElementById('temperature');
const weatherIcon = document.getElementById('weather-icon');
const weatherDesc = document.getElementById('weather-desc');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('wind-speed');
const feelsLike = document.getElementById('feels-like');
const pressure = document.getElementById('pressure');
const forecastContainer = document.getElementById('forecast-container');
const errorMessage = document.getElementById('error-message');
const errorText = document.getElementById('error-text');
const closeError = document.getElementById('close-error');

// Variables d'état
let currentCity = 'azefoune';
let isDarkMode = false;

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    // Mettre à jour la date actuelle
    updateCurrentDate();
    
    // Vérifier si une ville est sauvegardée dans localStorage
    const savedCity = localStorage.getItem('weatherCity');
    if (savedCity) {
        currentCity = savedCity;
        cityInput.value = savedCity;
    }
    
    // Vérifier le mode sombre
    const savedTheme = localStorage.getItem('weatherTheme');
    if (savedTheme === 'dark') {
        enableDarkMode();
    }
    
    // Charger les données météo initiales
    getWeatherData(currentCity);
    
    // Événements
    searchBtn.addEventListener('click', () => {
        const city = cityInput.value.trim();
        if (city) {
            getWeatherData(city);
        }
    });
    
    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const city = cityInput.value.trim();
            if (city) {
                getWeatherData(city);
            }
        }
    });
    
    locationBtn.addEventListener('click', getLocationWeather);
    
    themeBtn.addEventListener('click', toggleTheme);
    
    closeError.addEventListener('click', () => {
        errorMessage.classList.add('hidden');
    });
    
    // Mettre à jour la date toutes les minutes
    setInterval(updateCurrentDate, 60000);
});

// Fonction pour obtenir les données météo
async function getWeatherData(city) {
    try {
        // API pour les données actuelles
        const currentResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric&lang=fr`
        );
        
        if (!currentResponse.ok) {
            if (currentResponse.status === 404) {
                showError('Ville non trouvée. Veuillez vérifier le nom.');
            } else {
                showError('Erreur lors de la récupération des données.');
            }
            return;
        }
        
        const currentData = await currentResponse.json();
        
        // API pour les prévisions sur 5 jours
        const forecastResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric&lang=fr`
        );
        
        if (!forecastResponse.ok) {
            showError('Erreur lors de la récupération des prévisions.');
            return;
        }
        
        const forecastData = await forecastResponse.json();
        
        // Mettre à jour l'interface
        updateCurrentWeather(currentData);
        updateForecast(forecastData);
        
        // Sauvegarder la ville dans localStorage
        localStorage.setItem('weatherCity', city);
        currentCity = city;
        
        // Mettre à jour le fond en fonction de la météo
        updateBackground(currentData.weather[0].main);
        
    } catch (error) {
        console.error('Erreur:', error);
        showError('Erreur de connexion. Vérifiez votre connexion Internet.');
    }
}

// Fonction pour mettre à jour l'affichage météo actuel
function updateCurrentWeather(data) {
    cityName.textContent = `${data.name}, ${data.sys.country}`;
    temperature.textContent = Math.round(data.main.temp);
    weatherDesc.textContent = data.weather[0].description;
    humidity.textContent = `${data.main.humidity}%`;
    windSpeed.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
    feelsLike.textContent = `${Math.round(data.main.feels_like)}°C`;
    pressure.textContent = `${data.main.pressure} hPa`;
    
    // Mettre à jour l'icône météo
    const iconCode = data.weather[0].icon;
    weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    weatherIcon.alt = data.weather[0].description;
}

// Fonction pour mettre à jour les prévisions
function updateForecast(data) {
    // Vider le conteneur
    forecastContainer.innerHTML = '';
    
    // Filtrer les données pour obtenir une prévision par jour (à midi)
    const dailyForecasts = data.list.filter(item => item.dt_txt.includes('12:00:00')).slice(0, 5);
    
    // Formatter les dates en français
    const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
    });
    
    dailyForecasts.forEach(forecast => {
        const forecastDate = new Date(forecast.dt * 1000);
        const dayElement = document.createElement('div');
        dayElement.className = 'forecast-day';
        
        dayElement.innerHTML = `
            <div class="forecast-date">${dateFormatter.format(forecastDate)}</div>
            <img class="forecast-icon" src="https://openweathermap.org/img/wn/${forecast.weather[0].icon}@2x.png" alt="${forecast.weather[0].description}">
            <div class="forecast-desc">${forecast.weather[0].description}</div>
            <div class="forecast-temp">
                <span class="temp-max">${Math.round(forecast.main.temp_max)}°</span>
                <span class="temp-min">${Math.round(forecast.main.temp_min)}°</span>
            </div>
        `;
        
        forecastContainer.appendChild(dayElement);
    });
}

// Fonction pour obtenir la météo par géolocalisation
function getLocationWeather() {
    if (!navigator.geolocation) {
        showError('La géolocalisation n\'est pas supportée par votre navigateur.');
        return;
    }
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const { latitude, longitude } = position.coords;
                
                // API pour les données actuelles par coordonnées
                const response = await fetch(
                    `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric&lang=fr`
                );
                
                if (!response.ok) {
                    showError('Impossible de récupérer les données de localisation.');
                    return;
                }
                
                const data = await response.json();
                
                // Mettre à jour l'input avec la ville détectée
                cityInput.value = data.name;
                
                // Obtenir les données météo pour cette ville
                getWeatherData(data.name);
                
            } catch (error) {
                console.error('Erreur:', error);
                showError('Erreur lors de la géolocalisation.');
            }
        },
        (error) => {
            console.error('Erreur de géolocalisation:', error);
            showError('Impossible d\'accéder à votre position. Vérifiez les permissions.');
        }
    );
}

// Fonction pour mettre à jour la date actuelle
function updateCurrentDate() {
    const now = new Date();
    const options = {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    
    currentDate.textContent = now.toLocaleDateString('fr-FR', options);
}

// Fonction pour afficher les messages d'erreur
function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove('hidden');
}

// Fonction pour basculer entre les modes clair/sombre
function toggleTheme() {
    if (isDarkMode) {
        disableDarkMode();
    } else {
        enableDarkMode();
    }
}

function enableDarkMode() {
    document.body.classList.add('dark-mode');
    themeBtn.innerHTML = '<i class="fas fa-sun"></i> Mode clair';
    isDarkMode = true;
    localStorage.setItem('weatherTheme', 'dark');
}

function disableDarkMode() {
    document.body.classList.remove('dark-mode');
    themeBtn.innerHTML = '<i class="fas fa-moon"></i> Mode sombre';
    isDarkMode = false;
    localStorage.setItem('weatherTheme', 'light');
}

// Fonction pour mettre à jour le fond selon la météo
function updateBackground(weatherCondition) {
    const body = document.body;
    
    // Supprimer les classes précédentes
    body.classList.remove('sunny-bg', 'cloudy-bg', 'rainy-bg', 'snowy-bg', 'stormy-bg', 'clear-bg');
    
    // Ajouter la classe correspondante à la météo
    switch(weatherCondition.toLowerCase()) {
        case 'clear':
            body.classList.add('clear-bg');
            break;
        case 'clouds':
            body.classList.add('cloudy-bg');
            break;
        case 'rain':
        case 'drizzle':
            body.classList.add('rainy-bg');
            break;
        case 'snow':
            body.classList.add('snowy-bg');
            break;
        case 'thunderstorm':
            body.classList.add('stormy-bg');
            break;
        case 'sun':
        case 'sunny':
            body.classList.add('sunny-bg');
            break;
        default:
            // Utiliser le fond par défaut
            break;
    }
}

// Ajouter les styles pour les fonds dynamiques (ajouter à la fin du CSS si nécessaire)
const style = document.createElement('style');
style.textContent = `
    .sunny-bg {
        background-image: linear-gradient(135deg, #f6d365 0%, #fda085 100%) !important;
    }
    
    .cloudy-bg {
        background-image: linear-gradient(135deg, #a3bded 0%, #6991c7 100%) !important;
    }
    
    .rainy-bg {
        background-image: linear-gradient(135deg, #4c669f 0%, #3b5998 50%, #192f6a 100%) !important;
    }
    
    .snowy-bg {
        background-image: linear-gradient(135deg, #e6e9f0 0%, #eef1f5 100%) !important;
    }
    
    .stormy-bg {
        background-image: linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%) !important;
    }
    
    .clear-bg {
        background-image: linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%) !important;
    }
    
    .dark-mode.sunny-bg, .dark-mode.cloudy-bg, 
    .dark-mode.rainy-bg, .dark-mode.snowy-bg,
    .dark-mode.stormy-bg, .dark-mode.clear-bg {
        filter: brightness(0.7);
    }
`;

document.head.appendChild(style);