// src/components/Stepper.jsx
import React from "react";
import "./Stepper.css";

const Stepper = ({ activeStep = 0, setActiveStep }) => {
  const steps = ["Select Event Type", "Add Event Details"];

  return (
    <div className="stepper-wrapper">
      <div className="step-indicator-row">
        {steps.map((step, index) => (
          <React.Fragment key={index}>
            <div
              className={`step-indicator ${activeStep === index ? "active" : ""}`}
            >
              <div
                className="step-indicator-inner"
                style={{
                  backgroundColor:
                    activeStep === index
                      ? "#5227ff"
                      : index < activeStep
                      ? "#6d28d9"
                      : "#d1d5db",
                  color: "white",
                }}
              >
                {index + 1}
              </div>
            </div>
            {index < steps.length - 1 && (
              <div
                className="step-connector"
                style={{
                  backgroundColor:
                    index < activeStep ? "#5227ff" : "#d1d5db",
                }}
              ></div>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="step-labels">
        {steps.map((step, index) => (
          <span
            key={index}
            className={`step-label ${
              activeStep === index ? "active-label" : ""
            }`}
          >
            {step}
          </span>
        ))}
      </div>
    </div>
  );
};

export default Stepper;
