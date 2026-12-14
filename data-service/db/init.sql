-- BlueWatch: schema e dati di prova
-- Eseguito automaticamente da PostgreSQL solo al primo avvio (volume vuoto).

CREATE TABLE missions (
    idmission SERIAL PRIMARY KEY,
    title     TEXT NOT NULL,
    location  TEXT,
    status    TEXT DEFAULT 'open',
    latitude  DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    date      DATE
);

CREATE TABLE volunteers (
    idvolunteer SERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    surname     TEXT
);

CREATE TABLE reports (
    idreport    SERIAL PRIMARY KEY,
    type        TEXT,
    description TEXT NOT NULL,
    volunteerid INTEGER CONSTRAINT fk_volunteer_id REFERENCES volunteers(idvolunteer),
    missionid   INTEGER CONSTRAINT fk_mission_id REFERENCES missions(idmission)
);

-- Missioni (coordinate approssimative, date relative a oggi per avere previsioni meteo valide)
INSERT INTO missions (idmission, title, location, status, latitude, longitude, date) VALUES
(101, 'Coastal Clean', 'Miami', 'closed', 25.76, -80.19, CURRENT_DATE + 1),
(102, 'Reef Sweep', 'Cairns', 'in progress', -16.92, 145.77, CURRENT_DATE + 1),
(103, 'Coral Care', 'Okinawa', 'open', 26.21, 127.68, CURRENT_DATE + 2),
(104, 'Harbor Debris', 'Sydney', 'in progress', -33.86, 151.21, CURRENT_DATE + 2),
(105, 'Cliffside Watch', 'Cornwall', 'closed', 50.27, -5.05, CURRENT_DATE + 3),
(106, 'Posidonia Seagrass & Seabed Mapping', 'Villasimius', 'open', 39.14, 9.52, CURRENT_DATE + 3),
(107, 'Harbor Plastic Cleanup', 'Alghero', 'open', 40.56, 8.32, CURRENT_DATE + 4),
(108, 'Coastal Pollution Monitoring', 'Santa Margherita di Pula', 'open', 38.98, 8.89, CURRENT_DATE + 4);

-- Volontari
INSERT INTO volunteers (idvolunteer, name, surname) VALUES
(201, 'John', 'Smith'),
(202, 'Yuki', 'Tanaka'),
(203, 'Maria', 'Garcia'),
(204, 'Liam', 'O''Connor'),
(205, 'Chen', 'Wei'),
(206, 'Fatima', 'Al-Fayed'),
(207, 'Chloe', 'Dubois'),
(208, 'Aarav', 'Patel'),
(209, 'Mario', 'Rossi'),
(210, 'Elena', 'Santoro'),
(211, 'David', 'Rizzo'),
(212, 'Francesca', 'Lombardi'),
(213, 'Matthew', 'Sanna'),
(214, 'Claire', 'Serra'),
(2001, 'Alberto', 'Bianchi');

-- Report (tipi normalizzati: minuscolo, underscore)
INSERT INTO reports (idreport, type, description, volunteerid, missionid) VALUES
(301, 'pollution', 'Plastic bottles washing up on the shore', 203, 101),
(302, 'animal_found', 'Stranded seal pup resting on rocks', 201, 105),
(303, 'pollution', 'Ghost nets tangled in the coral reef', 205, 102),
(304, 'animal_found', 'Sea turtle stuck in fishing line', 202, 103),
(305, 'pollution', 'Oil slick drifting near docked boats', 206, 104),
(306, 'animal_found', 'Injured pelican unable to fly', 206, 104),
(307, 'monitoring', 'Extensive Seagrass meadow detected in healthy condition during underwater mapping.', 213, 106),
(308, 'cleanup', 'Collected approximately 8kg of plastic waste and abandoned cans near the marina.', 211, 107),
(309, 'pollution', 'Reported suspicious water discoloration and collected samples for lab analysis.', 212, 108),
(310, 'cleanup', 'Assisted in removing bulky debris from the shoreline and logging survey data.', 213, 106),
(311, 'sighting', 'Spotted a Loggerhead sea turtle (Caretta caretta) in distress; notified local coast guard.', 210, 107),
(312, 'hazard', 'Strong rip current near the beach access', 203, 101),
(313, 'hazard', 'Floating debris field blocking the channel', 201, 101),
(314, 'hazard', 'Jellyfish bloom reported near the dive site', 213, 106);

-- Allinea le sequenze agli id inseriti a mano
SELECT setval(pg_get_serial_sequence('missions', 'idmission'), (SELECT MAX(idmission) FROM missions));
SELECT setval(pg_get_serial_sequence('volunteers', 'idvolunteer'), (SELECT MAX(idvolunteer) FROM volunteers));
SELECT setval(pg_get_serial_sequence('reports', 'idreport'), (SELECT MAX(idreport) FROM reports));