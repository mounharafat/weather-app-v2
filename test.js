const api = {
    base: "http://api.weatherapi.com/v1/",
    key: "e0381a8d173a46fca7243002250305",
  };
  
  const searchInput = document.querySelector(".search-input");
  const unitButtons = document.querySelectorAll(".unit");
  const loader = document.querySelector(".loader");
  let currentUnit = "metric"; 
  
  // Load last city >> local storage
  window.addEventListener("load", () => {
    const lastCity = localStorage.getItem("lastCity") || "Cairo";
    getWeather(lastCity);
  });
  
  // unit buttons
  unitButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      unitButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentUnit = btn.textContent.includes("F") ? "imperial" : "metric";
      const city = document.querySelector(".city").textContent;
      getWeather(city);
    });
  });
  
  // handle search input
  searchInput.addEventListener("keypress", async(e) => {
    if (e.key === "Enter") {
      const city = searchInput.value.trim();
      if (city) {
        loader.style.display="inline-block";
        await getWeather(city);
        addToRecentSearches(city);
        localStorage.setItem("lastCity", city);
        loader.style.display="none";
      }
    }
  });
  
  // autocomplete suggestions
  const suggestionsContainer = document.createElement("div");
  suggestionsContainer.classList.add("suggestions");
  searchInput.parentNode.appendChild(suggestionsContainer);
  
  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim();
    suggestionsContainer.innerHTML = "";
  
    if (!query) {
      showRecentSuggestions();
      return;}
    fetch(`${api.base}search.json?key=${api.key}&q=${query}`)
      .then((res) => res.json())
      .then((cities) => {
        if (!cities.length) {
          suggestionsContainer.innerHTML = `<p class="no-result">Results not found</p>`;
          return;
        }
        cities.forEach((city) => {
          const option = document.createElement("div");
          option.classList.add("suggestion");
          option.textContent = `${city.name}, ${city.country}`;
          option.addEventListener("click", () => {
            searchInput.value = city.name;
            getWeather(city.name);
            addToRecentSearches(city.name);
            suggestionsContainer.innerHTML = "";
          });
          suggestionsContainer.appendChild(option);
        });
      })
      .catch(() => {
        suggestionsContainer.innerHTML = `<p class="no-result">Error loading suggestions</p>`;
      });
  });
  
  //show recents when foc
  searchInput.addEventListener("focus", showRecentSuggestions);
  // Show recent search suggestions
  function showRecentSuggestions() {
    const recent = JSON.parse(localStorage.getItem("recentCities")) || [];
    suggestionsContainer.innerHTML = "";
    if (recent.length === 0) {
      suggestionsContainer.innerHTML = `<p class="no-result">You have no recent locations</p>`;
      return;
    }
  
    const clearAllBtn = document.createElement("button");
    clearAllBtn.textContent = "Clear All";
    clearAllBtn.classList.add("clear-all");
    clearAllBtn.addEventListener("click", () => {
      localStorage.removeItem("recentCities");
      suggestionsContainer.innerHTML = `<p class="no-result">You have no recent locations</p>`;
    });
    suggestionsContainer.appendChild(clearAllBtn);
  
    recent.forEach((city) => {
      fetch(`${api.base}/current.json?key=${api.key}&q=${city}`)
        .then((res) => res.json())
        .then((data) => {
          const option = document.createElement("div");
          option.classList.add("suggestion");
          option.innerHTML = `
            <div class="suggestion-content">
              <div class="weather-info">
                <img src="https:${data.current.condition.icon}" width="32" height="32" alt="${data.current.condition.text}">
                <div>
                  <strong>${data.location.name}</strong><br>
                  <small>${Math.round(data.current.temp_c)}°C, ${data.current.condition.text}</small>
                </div>
              </div>
              <span class="delete-icon" title="Remove">🗑️</span>
            </div>`;
          option.querySelector(".weather-info").addEventListener("click", () => {
            searchInput.value = data.location.name;
            getWeather(data.location.name);
            addToRecentSearches(data.location.name);
            suggestionsContainer.innerHTML = "";
          });
  
          option.querySelector(".delete-icon").addEventListener("click", (e) => {
            e.stopPropagation();
            const updated = recent.filter((item) => item !== data.location.name);
            localStorage.setItem("recentCities", JSON.stringify(updated));
            option.remove();
            if (updated.length === 0) {
              suggestionsContainer.innerHTML = `<p class="no-result">You have no recent locations</p>`;
            }
          });
  
          suggestionsContainer.appendChild(option);
        });
    });
  }
  
  // save recent searches
  function addToRecentSearches(city) {
    let recent = JSON.parse(localStorage.getItem("recentCities")) || [];
    recent = recent.filter((c) => c.toLowerCase() !== city.toLowerCase());
    recent.unshift(city);
    if (recent.length > 5) recent = recent.slice(0, 5);
    localStorage.setItem("recentCities", JSON.stringify(recent));
  }
  
  // main 
  function getWeather(city) {
    fetch(`${api.base}forecast.json?key=${api.key}&q=${city}&days=7&aqi=no&alerts=no`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.forecast || data.forecast.forecastday.length === 0) {
          throw new Error("Forecast data not available.");
        }
  
        updateCurrentWeather(data);
        updateHourly(data.forecast.forecastday[0].hour);
        updateWeekForecast(data.forecast.forecastday);
      })
      .catch((err) => {
        console.error(err);
        alert("Error: " + err.message);
      });
  }
  
  // display current weather
  function updateCurrentWeather(data) {
    const isImperial = currentUnit === "imperial";
    const unitKey = isImperial ? "f" : "c";
  
    document.querySelector(".city").textContent = data.location.name;
    document.querySelector(".date").textContent = new Date(data.location.localtime).toDateString();
  
    const max = Math.round(data.forecast.forecastday[0].day[`maxtemp_${unitKey}`]);
    const min = Math.round(data.forecast.forecastday[0].day[`mintemp_${unitKey}`]);
    document.querySelector(".temp").textContent = `${max}° / ${min}°`;
  
    document.querySelector(".weather-icon").innerHTML = `<img src="https:${data.current.condition.icon}" alt="${data.current.condition.text}" width="80">`;
  
    const details = document.querySelectorAll(".detail span");
    details[0].textContent = data.forecast.forecastday[0].astro.sunrise;
    details[1].textContent = data.forecast.forecastday[0].astro.sunset;
    details[2].textContent = `${data.forecast.forecastday[0].day.daily_chance_of_rain}%`;
    details[3].textContent = `${data.current.wind_kph} km/h`;
    details[4].textContent = data.current.uv;
    const feelsLike = Math.round(data.current[`feelslike_${unitKey}`]);
    details[5].textContent = `${feelsLike}°`;
  }
  
  // display hourly 
  function updateHourly(hours) {
    const hourlyContainer = document.querySelector(".hourly");
    const unitKey = currentUnit === "imperial" ? "f" : "c";
  
    hourlyContainer.innerHTML = "";
    hours.slice(0, 24).forEach((hour) => {
      const time = hour.time.split(" ")[1];
      const icon = `https:${hour.condition.icon}`;
      const temp = `${Math.round(hour[`temp_${unitKey}`])}°`;
  
      hourlyContainer.innerHTML += `
        <div class="hour">
          <p>${time}</p>
          <img src="${icon}" alt="">
          <p>${temp}</p>
        </div>
      `;
    });
  }
  
  // display 7day forecast
  function updateWeekForecast(days) {
    const weekContainer = document.querySelector(".week");
    const unitKey = currentUnit === "imperial" ? "f" : "c";
  
    weekContainer.innerHTML = "";
    days.forEach((day) => {
      const date = new Date(day.date);
      const dayName = date.toLocaleDateString("en-US", { weekday: "long" });
      const icon = `https:${day.day.condition.icon}`;
      const max = Math.round(day.day[`maxtemp_${unitKey}`]);
      const min = Math.round(day.day[`mintemp_${unitKey}`]);
      const temp = `${max}° / ${min}°`;
  
      weekContainer.innerHTML += `
        <div class="day">
          <div>
            <strong>${date.getDate()} ${date.toLocaleDateString("en-US", { month: "short" })}</strong><br>
            <span>${dayName}</span>
          </div>
          <img src="${icon}" alt="">
          <div>${temp}</div>
        </div>
      `;
    });
  }
  