// SQL queries for the missions table.
// $1, $2, ... are placeholders: the values are passed separately to pool.query(),
// so no string concatenation is needed (this prevents SQL injection).

// Columns returned for a mission. to_char formats the date as 'YYYY-MM-DD',
// so it is not shifted by the time zone when converted to JSON.
const columns = "idmission, title, location, status, latitude, longitude, to_char(date, 'YYYY-MM-DD') AS date";

// Find a mission by its id
const getMissionbyId = `SELECT ${columns} FROM missions WHERE idmission = $1`;
// Return all missions
const getMissionList = `SELECT ${columns} FROM missions ORDER BY idmission`;
// Insert a new mission
const postMission = "INSERT INTO missions (idmission, title, location, status) VALUES ($1, $2, $3, $4)";
// Return all reports of a given mission
const getReportsByMission = "SELECT * FROM reports WHERE missionid = $1 ORDER BY idreport";

module.exports = {
    getMissionbyId,
    getMissionList,
    postMission,
    getReportsByMission
};