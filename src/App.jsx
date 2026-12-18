
import { useState } from "react";
import "./App.css";

const API_KEY = import.meta.env.VITE_WEATHER_API_KEY;

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch current weather and forecast using coordinates
  async function fetchWeather(lat, lon) {
    if (!API_KEY) {
      throw new Error("API key is missing. Please check your .env file.");
    }

    const currentURL =
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;

    const forecastURL =
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;

    const [currentResponse, forecastResponse] = await Promise.all([
      fetch(currentURL),
      fetch(forecastURL)
    ]);

    const currentData = await currentResponse.json();
    const forecastData = await forecastResponse.json();

    if (!currentResponse.ok) {
      throw new Error(currentData.message || "Unable to get current weather.");
    }

    if (!forecastResponse.ok) {
      throw new Error(forecastData.message || "Unable to get forecast.");
    }

    setWeather(currentData);

    // Select the forecast reading around midday for each day
    const dailyForecast = forecastData.list
      .filter((item) => item.dt_txt.includes("12:00:00"))
      .slice(0, 5);

    setForecast(dailyForecast);
    setCity(currentData.name);
  }

  // Search weather by city name
  async function searchWeather() {
    if (!city.trim()) {
      setError("Please enter a city name.");
      return;
    }

    if (!API_KEY) {
      setError("API key is missing. Please check your .env file.");
      return;
    }

    setLoading(true);
    setError("");
    setWeather(null);
    setForecast([]);

    try {
      const url =
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city.trim())}&appid=${API_KEY}&units=metric`;

      const response = await fetch(url);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "City not found.");
      }

      await fetchWeather(data.coord.lat, data.coord.lon);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // Detect current location
  function detectLocation() {
    if (!navigator.geolocation) {
      setError("Your browser does not support location detection.");
      return;
    }

    setLoading(true);
    setError("");
    setWeather(null);
    setForecast([]);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          await fetchWeather(latitude, longitude);
        } catch (err) {
          setError(err.message || "Unable to fetch location weather.");
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        if (error.code === 1) {
          setError("Location permission denied. Please allow location access.");
        } else if (error.code === 2) {
          setError("Your current location could not be determined.");
        } else {
          setError("Location request timed out. Please try again.");
        }

        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  // Format date for forecast cards
  function formatDay(date) {
    return new Date(date.replace(" ", "T")).toLocaleDateString("en-US", {
      weekday: "short"
    });
  }

  return (
    <div className="app">
      <header className="header">
        <h2>☁ WeatherNow</h2>
        <p>Weather Forecast Dashboard</p>
      </header>

      <main className="container">
        <section className="search-section">
          <h1>Weather Forecast</h1>
          <p>Check real-time weather and upcoming forecasts.</p>

          <div className="search-box">
            <input
              type="text"
              placeholder="Enter city name..."
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") searchWeather();
              }}
            />

            <button onClick={searchWeather}>Search</button>

            <button className="location-btn" onClick={detectLocation}>
              📍 My Location
            </button>
          </div>
        </section>

        {loading && (
          <p className="message">Loading weather information...</p>
        )}

        {error && (
          <p className="error">{error}</p>
        )}

        {weather && (
          <>
            <section className="weather-card">
              <div>
                <h2>
                  {weather.name}, {weather.sys.country}
                </h2>

                <p className="description">
                  {weather.weather[0].description}
                </p>

                <h1>{Math.round(weather.main.temp)}°C</h1>

                <p>
                  Feels like {Math.round(weather.main.feels_like)}°C
                </p>
              </div>

              <img
                src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`}
                alt={weather.weather[0].description}
              />
            </section>

            <section className="details">
              <div className="detail-card">
                <h3>💧 Humidity</h3>
                <p>{weather.main.humidity}%</p>
              </div>

              <div className="detail-card">
                <h3>💨 Wind Speed</h3>
                <p>{weather.wind.speed} m/s</p>
              </div>

              <div className="detail-card">
                <h3>🌡 Pressure</h3>
                <p>{weather.main.pressure} hPa</p>
              </div>
            </section>

            <section className="forecast-section">
              <h2>5-Day Forecast</h2>

              <div className="forecast-grid">
                {forecast.map((item) => (
                  <div className="forecast-card" key={item.dt}>
                    <h3>{formatDay(item.dt_txt)}</h3>

                    <img
                      src={`https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`}
                      alt={item.weather[0].description}
                    />

                    <p>{Math.round(item.main.temp)}°C</p>

                    <small>{item.weather[0].description}</small>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>

      <footer>
        <p>© 2026 WeatherNow | Built with React and OpenWeatherMap</p>
      </footer>
    </div>
  );
}

export default App;
