package esign.demo.validator;

record Report(String file, ValidationOutcome outcome, boolean timestampsChecked) {}
