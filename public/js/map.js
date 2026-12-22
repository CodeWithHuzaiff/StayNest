const mapDiv = document.getElementById("map");
const mapDataEl = document.getElementById("map-data");

if (mapDiv && mapDataEl) {
  const mapToken = mapDiv.dataset.token;
  const mapData = JSON.parse(mapDataEl.textContent);

  if (mapToken && Array.isArray(mapData.coordinates) && mapData.coordinates.length === 2) {
    mapboxgl.accessToken = mapToken;

    const map = new mapboxgl.Map({
      container: "map",
      style: "mapbox://styles/mapbox/standard-satellite",
      center: mapData.coordinates,
      zoom: 9,
    });

    const popupContent = document.createElement("div");
    const heading = document.createElement("h4");
    heading.textContent = mapData.location || "";
    const note = document.createElement("p");
    note.textContent = "Exact location will be provided after booking";
    popupContent.appendChild(heading);
    popupContent.appendChild(note);

    new mapboxgl.Marker({ color: "red" })
      .setLngLat(mapData.coordinates)
      .setPopup(new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupContent))
      .addTo(map);
  }
}