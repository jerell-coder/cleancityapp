// Initialisation de la carte
const map = L.map('map').setView([0, 0], 2);

// Ajout de la couche OpenStreetMap
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

// Variables globales
let userMarker = null;
let debrisMarkers = [];
let debrisReports = JSON.parse(localStorage.getItem('debrisReports')) || [];

// Éléments du DOM

const locateBtn = document.getElementById('locate-btn');
const reportBtn = document.getElementById('report-btn');
const viewReportsBtn = document.getElementById('view-reports-btn');
const reportModal = document.getElementById('report-modal');
const closeModal = document.getElementsByClassName('close')[0];
const reportForm = document.getElementById('report-form');

// Localiser l'utilisateur
locateBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(

            (position) => {
                const { latitude, longitude } = position.coords;
                
                // Centrer la carte sur la position de l'utilisateur
                map.setView([latitude, longitude], 15);
                
                // Ajouter ou mettre à jour le marqueur de l'utilisateur
                if (userMarker) {
                    userMarker.setLatLng([latitude, longitude]);
                } else {
                    userMarker = L.marker([latitude, longitude], {
                        icon: L.divIcon({
                            className: 'user-marker',
                            html: '<div style="background-color: blue; width: 20px; height: 20px; border-radius: 50%;"></div>',
                            iconSize: [20, 20]
                        })
                    }).addTo(map).bindPopup('Votre position');
                }
            },
            (error) => {
                alert(`Erreur de géolocalisation: ${error.message}`);
            }
        );
    } else {
        alert('La géolocalisation n\'est pas supportée par votre navigateur.');
    }
});

// Ouvrir le modal de signalement
reportBtn.addEventListener('click', () => {

    reportModal.style.display = 'block';
});

// Fermer le modal
closeModal.addEventListener('click', () => {
    reportModal.style.display = 'none';
});

// Fermer le modal en cliquant à l'extérieur
window.addEventListener('click', (event) => {
    if (event.target === reportModal) {
        reportModal.style.display = 'none';
    }
});

// Soumission du formulaire de signalement
reportForm.addEventListener('submit', (e) => {

    e.preventDefault();
    
    const debrisType = document.getElementById('debris-type').value;
    const debrisAmount = document.getElementById('debris-amount').value;
    const debrisNotes = document.getElementById('debris-notes').value;
    
    if (!debrisType || !debrisAmount) {
        alert('Veuillez remplir tous les champs obligatoires.');
        return;
    }
    
    // Obtenir la position actuelle de la carte (centre)
    const center = map.getCenter();
    const report = {
        id: Date.now(),

        latitude: center.lat,
        longitude: center.lng,
        type: debrisType,
        amount: debrisAmount,
        notes: debrisNotes,
        date: new Date().toISOString()
    };
    
    // Ajouter le signalement à la liste
    debrisReports.push(report);
    localStorage.setItem('debrisReports', JSON.stringify(debrisReports));
    
    // Ajouter un marqueur sur la carte
    addDebrisMarker(report);
    
    // Fermer le modal et réinitialiser le formulaire
    reportModal.style.display = 'none';
    reportForm.reset();
    
    alert('Signalement envoyé avec succès!');
});

// Afficher tous les signalements
viewReportsBtn.addEventListener('click', () => {
    // Supprimer les anciens marqueurs
    clearDebrisMarkers();
    
    // Ajouter tous les signalements comme marqueurs
    debrisReports.forEach(report => addDebrisMarker(report));
    
    // Si des signalements existent, ajuster la vue pour tous les voir
    if (debrisReports.length > 0) {
        const markerGroup = new L.featureGroup(debrisMarkers);
        map.fitBounds(markerGroup.getBounds().pad(0.1));

    }
});

// Fonction pour ajouter un marqueur de débris
function addDebrisMarker(report) {
    let markerColor;
    let iconSize;
    
    // Déterminer la couleur en fonction de la quantité
    switch(report.amount) {
        case 'faible':
            markerColor = 'green';
            iconSize = [20, 20];
            break;
        case 'moyenne':
            markerColor = 'orange';
            iconSize = [25, 25];
            break;
        case 'forte':
            markerColor = 'red';

            iconSize = [30, 30];
            break;
        default:
            markerColor = 'gray';
            iconSize = [20, 20];
    }
    
    const marker = L.marker([report.latitude, report.longitude], {
        icon: L.divIcon({
            className: 'debris-marker',
            html: `<div style="background-color: ${markerColor}; width: ${iconSize[0]}px; height: ${iconSize[1]}px; border-radius: 50%; border: 2px solid white;"></div>`,
            iconSize: iconSize
        })
    }).addTo(map);
    
    // Ajouter une popup avec les détails

    const popupContent =
        "<strong>Type:</strong> ${report.type}<br>/n"+
       " <strong>Quantité:</strong> ${report.amount}<br>/n"+
        "<strong>Date:</strong> ${new Date(report.date).toLocaleString()}<br>/n"+
        "${report.notes ? `<strong>Notes:</strong> ${report.notes}` : ''}"
    ;
    
    marker.bindPopup(popupContent);
    
    // Stocker le marqueur pour référence future
    debrisMarkers.push(marker);
}

// Fonction pour supprimer tous les marqueurs de débris
function clearDebrisMarkers() {
    debrisMarkers.forEach(marker => map.removeLayer(marker));

    debrisMarkers = [];
}

// Charger les signalements existants au démarrage
window.addEventListener('load', () => {
    if (debrisReports.length > 0) {
        debrisReports.forEach(report => addDebrisMarker(report));
    }
});