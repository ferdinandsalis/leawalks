(function($) {

  var map = L.map('mapbox').setView([46.5, 11], 7);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 18
  }).addTo(map);

  var currentPath = window.location.pathname.replace(/\/$/, '');

  $('.Entry-locate').on('click', function(event){
    var $target = $(event.delegateTarget).closest('.Entry');
    map.panTo([$target.data('lat'), $target.data('long')]);
  });

  // Current location marker (Lea)
  var leaIcon = L.icon({
    iconUrl: '/assets/images/lea-marker.svg',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20]
  });

  $.getJSON('/current.geojson', function(data) {
    L.geoJSON(data, {
      pointToLayer: function(feature, latlng) {
        return L.marker(latlng, { icon: leaIcon });
      },
      onEachFeature: function(feature, layer) {
        if (feature.properties && feature.properties.description) {
          layer.bindPopup(feature.properties.description, {
            closeButton: false
          });
        }
      }
    }).addTo(map);
  });

  // Journal entry markers + route polyline
  $.getJSON('/journal/entries.geojson?v=2', function(data) {
    var line = [];
    var activeMarker = null;

    var entriesLayer = L.geoJSON(data, {
      pointToLayer: function(feature, latlng) {
        var entryUrl = feature.properties.url;
        var entryPath = entryUrl.replace(/^https?:\/\/[^\/]+/, '').replace(/\/$/, '');
        var isActive = currentPath === entryPath;

        return L.circleMarker(latlng, {
          radius: isActive ? 12 : 5,
          fillColor: isActive ? '#00a8e0' : '#fff',
          color: isActive ? '#fff' : '#00a8e0',
          weight: isActive ? 3 : 2,
          fillOpacity: 1,
          className: isActive ? 'marker-active' : ''
        });
      },
      onEachFeature: function(feature, layer) {
        var props = feature.properties;
        var entryPath = props.url.replace(/^https?:\/\/[^\/]+/, '').replace(/\/$/, '');
        var isActive = currentPath === entryPath;

        layer.bindTooltip(props.title, {
          direction: 'top',
          offset: [0, -8]
        });

        layer.on('click', function() {
          window.location.href = entryPath;
        });

        if (isActive) {
          activeMarker = layer;
        }

        if (props.tag && parseInt(props.tag) > 0) {
          line.push({ latlng: layer.getLatLng(), tag: parseInt(props.tag) });
        }
      }
    }).addTo(map);

    // Sort by tag ascending (route order: lowest tag = start, highest = most recent)
    line.sort(function(a, b) { return a.tag - b.tag; });
    line = line.map(function(item) { return item.latlng; });

    // Connect the route to the current location
    $.getJSON('/current.geojson', function(currentData) {
      if (currentData.features && currentData.features.length > 0) {
        var coords = currentData.features[0].geometry.coordinates;
        line.push(L.latLng(coords[1], coords[0]));
      }

      if (line.length > 0) {
        var polyline = L.polyline(line, {
          color: '#00A8E0',
          opacity: 0.6,
          weight: 5
        }).addTo(map);

        if (activeMarker) {
          map.setView(activeMarker.getLatLng(), 14);
          activeMarker.bringToFront();
        } else {
          map.fitBounds(polyline.getBounds(), { padding: [30, 30] });
        }
      } else {
        map.fitBounds(entriesLayer.getBounds(), { padding: [30, 30] });
      }
    });

  });
})(jQuery);
