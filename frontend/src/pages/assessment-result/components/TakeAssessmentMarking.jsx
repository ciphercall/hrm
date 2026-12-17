import Button from "@/components/ui/Button";
import KeyValuePair from "@/components/ui/KeyValuePair";
import Textinput from "@/components/ui/Textinput";

// Assessment metadata, questions এবং employee marks-এর editable grid দেখায়।
export default function TakeAssessmentMarking({
  selectedAssessment,
  questions,
  empType,
  answerInput,
  getMax,
  onMarkChange,
  onCreate,
  crLoading,
}) {
  return (
    <div>
      <h4 className="mt-4 mb-2">Assessment Info</h4>
      {selectedAssessment ? (
        <div className="border border-primary-500 rounded-md p-2">
          <KeyValuePair name="Assessment" value={selectedAssessment?.month} />
          <KeyValuePair
            name="Total Marks"
            value={selectedAssessment?.totalMark}
          />
          <KeyValuePair
            name="Mark per question"
            value={selectedAssessment?.totalMark / questions?.length}
          />
        </div>
      ) : null}

      <h4 className="mt-4">Questions</h4>
      {questions?.length > 0 ? (
        <div className="grid grid-cols-2 px-2 py-2 border border-primary-500 my-4 rounded-md">
          {questions
            .filter((question) =>
              empType?.toLowerCase() === "officer"
                ? parseInt(question?.forOfficer) === 1
                : parseInt(question?.forWorker) === 1
            )
            .map((question, index) => (
              <div
                className="grid grid-cols-2 border-r border-primary-500 px-2"
                key={question?.id || `question-${index}`}
              >
                Q{index + 1}: {question?.question}
              </div>
            ))}
        </div>
      ) : null}

      <h4 className="my-4">Marking Input</h4>
      {answerInput?.length > 0 && (
        <div
          className="grid items-center text-center bg-primary-500 p-4 rounded-md font-semibold"
          style={{ gridTemplateColumns: "60px 320px repeat(10, 90px) 90px" }}
        >
          <div>SL</div>
          <div className="text-left pl-2">Employee</div>
          {Object.keys(answerInput[0] || {})
            .filter((key) => key !== "employeeId" && key !== "Employee")
            .map((key) => (
              <div key={key}>{key}</div>
            ))}
        </div>
      )}
      {answerInput?.map((row, index) => (
        <div
          key={row?.employeeId || index}
          className="grid items-center p-2 rounded-md border-b border-gray-600"
          style={{ gridTemplateColumns: "60px 320px repeat(10, 90px) 100px" }}
        >
          <div className="text-center font-medium">{index + 1}</div>
          <div className="text-left pl-2 font-medium">{row?.Employee}</div>
          {Object.keys(row)
            .filter((key) => key !== "employeeId" && key !== "Employee")
            .map((key) => (
              <div
                key={`${row?.employeeId || index}-${key}`}
                className="flex justify-center items-center"
              >
                {key === "Total" ? (
                  <div className="w-20 text-center rounded-md border border-slate-600 bg-slate-700 py-2">
                    {row[key]}
                  </div>
                ) : (
                  <Textinput
                    type="number"
                    placeholder="0"
                    min="0"
                    max={getMax()}
                    value={row[key]}
                    onChange={(event) => onMarkChange(event, index, key)}
                    className={`w-20 text-center ${row[key] > getMax() ? "outline outline-red-500 focus:outline-red-500" : ""}`}
                  />
                )}
              </div>
            ))}
        </div>
      ))}
      <div className="flex items-center justify-end my-4">
        <Button
          text="Create"
          className="bg-primary-500 btn-primary"
          onClick={onCreate}
          isLoading={crLoading}
          disabled={crLoading}
        />
      </div>
    </div>
  );
}
