import Button from "@/components/ui/Button";
import dayjs from "dayjs";
import { useEffect, useState } from "react";

// Services
import AssessmentResultService from "@/services/AssessmentResultService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import KPIQuestionService from "@/services/KPIQuestionService";
import SectorService from "@/services/SectorService";
import KPIAssessmentService from "@/services/KPIAssessmentService";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import TakeAssessmentSetup from "./components/TakeAssessmentSetup";
import TakeAssessmentMarking from "./components/TakeAssessmentMarking";

const TakeAssessment = () => {
  const [employees, setEmployees] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [assessments, setAssessments] = useState([]);

  const [selectedAssessment, setSelectedAssessment] = useState(null);
  const [date, setDate] = useState("");
  const [sector, setSector] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [empType, setEmpType] = useState("");

  const [questions, setQuestions] = useState([]);
  const [answerInput, setAnswerInput] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [crLoading, setCrLoading] = useState(false);

  const navigate = useNavigate();

  // একটি employee-র mark row বদলে অন্য employee-দের row অপরিবর্তিত রাখে।
  const updateAnswerInput = (i, newValue) => {
    const updated = answerInput.map((item, idx) => {
      if (idx === i) {
        return { ...newValue };
      } else {
        return { ...item };
      }
    });

    return updated;
  };
  // Employee ও question list থেকে initial zero-mark rows তৈরি করে।
  const buildAnswerInput = (employees = [], questionsList = []) => {
    return employees.map((emp) => {
      const row = {
        Employee: emp?.employeeName,
        employeeId: emp?.employeeId,
      };

      questionsList?.forEach((_, index) => {
        row[`Q${index + 1}`] = 0;
      });

      row.Total = 0;

      return row;
    });
  };
  // Mark input upper limit ছাড়ালে নেয় না এবং row-এর total আবার হিসাব করে।
  const handleAssessmentChange = (e, index, fieldName) => {
    if (fieldName !== "Employee" && fieldName !== "Total") {
      const num = parseInt(e.target.value);
      if (num > getMax()) return;
    }

    const newDetail = {
      ...answerInput[index],
      [fieldName]: e.target.value,
    };

    let total = Object.keys(newDetail)
      .filter((name) => name?.startsWith("Q"))
      .reduce((prev, curr, idx) => {
        if (!isNaN(newDetail[curr])) {
          return prev + Number(newDetail[curr]);
        } else return prev;
      }, 0);

    newDetail["Total"] = total;

    return setAnswerInput(updateAnswerInput(index, newDetail));
  };

  // Approved facility records, matching questions, employee rows ও assessment info load করে।
  async function getAll(sectorId, empType, assessmentId) {
    setIsLoading(true);
    try {
      const facs = await new EmployeeFacilityService().getAll(
        sectorId,
        "",
        "approved",
        "",
        "",
        1
      );

      let questionsList = await new KPIQuestionService().getAll();
      questionsList = questionsList?.filter((ques) =>
        empType?.toLowerCase() === "officer"
          ? parseInt(ques?.forOfficer) === 1
          : parseInt(ques?.forWorker) === 1
      );

      const filteredEmployees = facs?.filter((emp) => {
        const facilityType = emp?.designation?.facilityType?.toLowerCase?.();

        return empType?.toLowerCase() === "officer"
          ? facilityType === "officer"
          : facilityType === "worker";
      });

      const answerInputFormat = buildAnswerInput(
        filteredEmployees,
        questionsList
      );

      const assessmentData = await new KPIAssessmentService().getOne(
        assessmentId
      );

      setSelectedAssessment(assessmentData);
      setAnswerInput(answerInputFormat);
      setEmployees(filteredEmployees);
      setQuestions(questionsList);
    } catch (err) {
      console.log(err);
    }
    setIsLoading(false);
  }

  // Form খোলার সময় sector ও assessment dropdown-এর option আনে।
  async function getSupp() {
    try {
      const secOpts = await new SectorService().options();
      const assessmentList = await new KPIAssessmentService().getAll();
      setAssessments(assessmentList);
      setSectors(secOpts);
    } catch (err) {}
  }

  // Marks-কে API payload করে result তৈরি করে এবং সফল হলে index-এ ফেরে।
  async function handleCreate() {
    setCrLoading(true);
    try {
      const payload = new FormData();
      payload.append("date", dayjs(date).format("YYYY-MM-DD"));
      payload.append("assessmentId", assessment?.value);
      payload.append("sectorId", sector?.value);
      payload.append("details", JSON.stringify(answerInput));

      const data = await new AssessmentResultService().create(payload);
      const msg = "Assessment result added!";

      toast.success(msg);
      navigate("/asmnt-results");
    } catch (err) {
      console.log(err);
    }
    setCrLoading(false);
  }

  // Assessment total থেকে প্রতিটি প্রশ্নের সর্বোচ্চ mark বের করে।
  function getMax() {
    if (questions?.length === 0) return 1;
    else return parseInt(selectedAssessment?.totalMark / questions?.length);
  }

  useEffect(() => {
    getSupp();
  }, []);

  return (
    <div>
      <div className="flex justify-end">
        <Link to="/asmnt-results">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500 "
          />
        </Link>
      </div>
      <h4>Take Assessment</h4>
      <TakeAssessmentSetup
        sectors={sectors}
        assessments={assessments}
        sector={sector}
        empType={empType}
        date={date}
        assessment={assessment}
        isLoading={isLoading}
        onSectorChange={setSector}
        onTypeChange={(event) => setEmpType(event.target.value)}
        onDateChange={setDate}
        onAssessmentChange={setAssessment}
        onLoad={() => getAll(sector?.value, empType, assessment?.value)}
      />
      <TakeAssessmentMarking
        selectedAssessment={selectedAssessment}
        questions={questions}
        empType={empType}
        answerInput={answerInput}
        getMax={getMax}
        onMarkChange={handleAssessmentChange}
        onCreate={handleCreate}
        crLoading={crLoading}
      />
    </div>
  );
};

export default TakeAssessment;
