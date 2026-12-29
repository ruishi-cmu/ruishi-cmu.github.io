(() => {
  const el = id => document.getElementById(id);
  const icon = (id, cls = '') => '<svg aria-hidden="true" class="' + cls + '"><use href="#' + id + '"/></svg>';
  const photo = (item, i) => 'assets/travel/photos/' + item.key + '-' + (i + 1) + '.jpg';
  const viewer = el('viewer');
  const map = createMap({preview, select});
  let country, selected = trips[0], current, photoIndex;

  let example = false;
  function choices() {
    return !country ? trips : example ? country.example : [country, ...(country.regions || [])];
  }

  function preview(place) {
    if (current === place) return;
    current = place;
    if (!country) selected = place;
    map.highlight(place);
    const list = choices();
    const number = n => String(n).padStart(2, '0');
    el('counter').textContent = (example ? 'Sample itinerary' : country ? country.name : 'Destination') +
      (list.length > 1 ? '  ' + number(list.indexOf(place) + 1) + ' / ' + number(list.length) : '');
    el('place').textContent = place.name;
    if (place.flag) el('place').insertAdjacentHTML('beforeend', '<span aria-hidden="true" class="flag">' + place.flag + '</span>');
    el('meta').classList.toggle('up-next', !!place.upcoming);
    el('meta').innerHTML = icon('pin') + (place.upcoming ? 'Up next' :
      example ? 'Days ' + place.days + ' · Sample photos' : 'Visited · Sample photos');
    el('explore').href = '#' + place.key;
    el('explore').querySelector('span').textContent = 'Explore ' + place.name;
    el('cities').hidden = true;
    el('note').textContent = place.note || (place.upcoming ? 'My next destination' : '');
    el('note').hidden = !el('note').textContent;
    el('album').hidden = !!place.upcoming;
    document.querySelector('.switcher').hidden = list.length < 2;
    for (const entry of el(country ? 'stops' : 'places').children) {
      if (entry.dataset.key === place.key) entry.setAttribute('aria-current', 'true');
      else entry.removeAttribute('aria-current');
    }
    el('album').replaceChildren(...(place.upcoming ? [] : [0, 1, 2]).map(i => {
      const button = document.createElement('button');
      const img = new Image();
      img.src = photo(place, i);
      img.alt = place.name + ' sample photo ' + (i + 1);
      button.append(img);
      button.setAttribute('aria-label', 'Enlarge ' + img.alt);
      button.onclick = () => { view(i); viewer.showModal(); };
      return button;
    }));
  }

  function select(place) {
    if (!country) { location.hash = place.key; return; }
    preview(place);
    if (place === country) map.resetCountry();
    else map.focus(place);
  }

  function step(amount) {
    const list = choices();
    const next = list[(list.indexOf(current) + amount + list.length) % list.length];
    if (country) select(next);
    else { preview(next); map.rotateTo(next.point); }
  }

  function showTrip(sample = false) {
    country = trips.find(t => t.key === location.hash.slice(1));
    example = !!(country?.example && sample);
    if (country) selected = country;
    current = null;
    document.title = (country ? country.name + ' | ' : '') + 'Travel Journal | Rui Shi';
    el('main').classList.toggle('detail', !!country);
    for (const id of ['intro', 'explore', 'globe-hint', 'browse']) el(id).hidden = !!country;
    el('city-hint').hidden = !country;
    el('region-hint').textContent = example ? 'Sample itinerary' : 'Explore regions';
    document.querySelector('.return').hidden = !country;
    el('sample').hidden = !country?.example;
    el('sample').textContent = example ? 'Country overview' : 'View sample itinerary';
    const list = choices();
    el('stops').replaceChildren(...(country && list.length > 1 ? list : []).map(place => {
      const entry = document.createElement('button');
      entry.dataset.key = place.key;
      if (example) {
        entry.className = 'stop';
        entry.innerHTML = '<span>Days ' + place.days + '</span><strong>' + place.name + '</strong>';
      } else {
        entry.className = 'region';
        entry.style.setProperty('--color', place.color || '#42e1ca');
        entry.textContent = place === country ? 'All' : place.name;
      }
      entry.onpointerenter = event => { if (event.pointerType === 'mouse') preview(place); };
      entry.onclick = () => select(place);
      return entry;
    }));
    map.show(country,example);
    preview(country ? list[0] : selected);
  }
  el('sample').onclick = () => showTrip(!example);

  const destinations = el('destinations');
  el('browse').onclick = () => destinations.showModal();
  el('close-list').onclick = () => destinations.close();
  el('stats').textContent = trips.filter(t => !t.upcoming).length + ' countries visited · 1 upcoming';
  for (const trip of trips) {
    const entry = document.createElement('a');
    entry.className = 'entry';
    entry.href = '#' + trip.key;
    entry.dataset.key = trip.key;
    entry.innerHTML = trip.upcoming ? '<span class="thumb planned">Up next</span>' + trip.name : '<span class="thumb"><img alt="" loading="lazy" src="' + photo(trip, 0) + '"></span>' + trip.name;
    entry.onclick = () => destinations.close();
    el('places').append(entry);
  }

  function view(index) {
    photoIndex = (index + 3) % 3;
    el('enlarged').src = photo(current, photoIndex);
    el('enlarged').alt = current.name + ' sample photo ' + (photoIndex + 1);
    el('caption').textContent = current.name + ' · ' + (photoIndex + 1) + ' / 3';
  }
  el('next').onclick = () => step(1);
  el('prev').onclick = () => step(-1);
  el('close-photo').onclick = () => viewer.close();
  el('prev-photo').onclick = () => view(photoIndex - 1);
  el('next-photo').onclick = () => view(photoIndex + 1);
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  document.addEventListener('keydown', event => {
    if (destinations.open) return;
    if (viewer.open) {
      if (event.key === 'ArrowRight') view(photoIndex + 1);
      if (event.key === 'ArrowLeft') view(photoIndex - 1);
    } else if (event.key === 'Escape' && country) location.hash = '';
  });
  window.addEventListener('hashchange', () => {
    showTrip();
    window.scrollTo({top: 0, behavior: 'instant'});
  });
  showTrip();
})();
