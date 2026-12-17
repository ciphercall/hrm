const darkMode = true;
const customStyles = {
  headCells: {
    style: {
      backgroundColor: darkMode ? "#1e293b" : "#CCC",
      borderBottom: `1px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      borderRight: `1px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      textAlign: "center",
      color: "#FFF",
      fontWeight: "700",
      fontSize: "14px",
      textAlign: "center",
    },
  },
  cells: {
    style: {
      borderBottom: `1px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      borderRight: `1px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      borderLeft: `0.5px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      textAlign: "center",
    },
  },
};

export default customStyles;
