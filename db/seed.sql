-- Optional sample data
INSERT INTO test_cases (description, module, application, steps, expected_result, status) VALUES
('Valid user can log in','Authentication','Web Portal','[{"page":"Login","action":"Enter valid credentials and click Sign in"}]','Dashboard is shown','Reviewed'),
('Wrong password is rejected','Authentication','Web Portal','[{"page":"Login","action":"Enter wrong password and click Sign in"}]','Error message, user stays on Login','Reviewed'),
('Add a new inventory item','Inventory','Web Portal','[{"page":"Inventory","action":"Click Add New"},{"page":"Add item pop-up","action":"Fill fields and click Save"}]','Item appears in the grid','Reviewed'),
('Save and Add keeps pop-up open','Inventory','Web Portal','[{"page":"Inventory","action":"Click Add New"},{"page":"Add item pop-up","action":"Click Save and Add"}]','Item saved, empty form shown','In Review'),
('Search filters the grid','Inventory','Web Portal','[{"page":"Inventory","action":"Type in search box"}]','Only matching rows remain','Draft'),
('Export report as CSV','Reports','Admin Console','[{"page":"Reports","action":"Click Export"}]','CSV file downloads','Draft');
