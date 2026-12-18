# SecondServe -- Software Requirements Specification (SRS)

**Version:** 1.0\
**Date:** 18 December 2026\
**Document type:** Software Requirements Specification\
**Project:** SecondServe -- Surplus Food Rescue

------------------------------------------------------------------------

## 1. Introduction

### 1.1 Purpose

This document defines the functional and non-functional requirements for
SecondServe, an application that helps canteens and event organisers
share surplus food with students and NGOs before it expires.

It serves as the reference for designing, developing, testing, and
demonstrating the application.

### 1.2 Scope

SecondServe connects two primary user groups:

-   **Donors:** Canteens and event organisers who have surplus food
    available.
-   **Claimers:** Students and NGO representatives who can reserve
    available food and collect it from the stated location.

The application will allow donors to create food listings, use
AI-assisted extraction to convert a natural-language description into
structured listing details, review the extracted information, and
publish the listing. Claimers can view available listings, filter them,
reserve portions, and receive a pickup code. Donors can verify the code
when food is collected.

The application will also provide an impact dashboard showing meals
saved and top donors.

### 1.3 Problem Statement

Good food is often wasted because nearby people who could use it do not
learn about the surplus food in time. SecondServe aims to make surplus
food information visible to potential claimers while it is still safe
and available for collection.

### 1.4 Definitions

  -----------------------------------------------------------------------
  Term                                Definition
  ----------------------------------- -----------------------------------
  Donor                               A canteen or event organiser who
                                      posts surplus food.

  Claimer                             A student or NGO representative who
                                      reserves food.

  Listing                             A published record describing
                                      surplus food available for
                                      collection.

  Claim                               A reservation made by a claimer
                                      against a food listing.

  Pickup code                         A unique code used by the donor to
                                      verify collection.

  Available quantity                  The number of portions that have
                                      not yet been reserved.

  Expiry time                         The date and time until which the
                                      listing is available for
                                      collection, as confirmed by the
                                      donor.

  AI extraction                       Conversion of a donor's
                                      natural-language message into
                                      structured listing fields.
  -----------------------------------------------------------------------

### 1.5 Intended Users

-   Donors who need to share surplus food quickly.
-   Students who want to find and reserve available food.
-   NGO representatives who may claim food for their organisation.
-   Project evaluators and administrators who review the application and
    its impact.

------------------------------------------------------------------------

## 2. Overall Description

### 2.1 Product Perspective

SecondServe is a role-based application with a donor-facing workflow and
a claimer-facing workflow. Both workflows use a shared set of food
listings and reservation records.

### 2.2 User Roles

#### Donor

A donor can:

-   Register and sign in.
-   Create a food listing.
-   Enter a natural-language description of surplus food.
-   Review and correct AI-extracted details.
-   Publish a confirmed listing.
-   View and manage their listings.
-   View reservations for their listings.
-   Verify a pickup code when a claimer collects food.

#### Claimer

A claimer can:

-   Register and sign in.
-   Browse active food listings.
-   Search and filter listings.
-   View listing details.
-   Reserve available portions.
-   View their reservation and pickup code.
-   View their claim status.

### 2.3 Operating Environment

The application is intended to be accessed through a modern web browser
on desktop and mobile devices.

### 2.4 Assumptions and Dependencies

-   Users have access to an internet connection.
-   Donors provide accurate food, quantity, location, and expiry
    information.
-   Donors review and confirm AI-extracted details before publishing.
-   The application can access its configured AI service when AI
    extraction is requested.
-   If AI extraction is unavailable, donors can enter listing details
    manually.
-   Pickup and collection take place at the location stated in the
    listing.
-   The application does not independently certify food safety. Donors
    remain responsible for the accuracy of food and allergen
    information.

### 2.5 Constraints

-   The application must support the core donor-to-claimer food rescue
    workflow.
-   A listing must not be claimable after its expiry time.
-   The available quantity must never become negative.
-   Concurrent reservations must not cause more portions to be reserved
    than are available.
-   AI-extracted information must be reviewed by the donor before
    publication.

------------------------------------------------------------------------

## 3. Functional Requirements

### 3.1 User Registration and Authentication

**FR-01:** The system shall allow a user to create an account.

**FR-02:** The system shall allow registered users to sign in and sign
out.

**FR-03:** The system shall associate each user with a role: Donor or
Claimer.

**FR-04:** The system shall restrict role-specific actions to authorised
users.

### 3.2 Donor Food Listing Creation

**FR-05:** The system shall provide donors with a form or message input
to describe surplus food.

**FR-06:** The donor shall be able to enter a natural-language message,
for example: "40 veg thalis at Hall B, good till 4 PM."

**FR-07:** The system shall provide an option to extract structured
listing information from the donor's message using AI.

**FR-08:** The system shall attempt to identify the following fields
from the message: - Food name or description - Quantity - Food category
(vegetarian or non-vegetarian) - Pickup location - Expiry date and
time - Likely allergens, where identifiable

**FR-09:** The system shall display the extracted information to the
donor for review.

**FR-10:** The donor shall be able to edit or correct any extracted
field.

**FR-11:** The system shall require donor confirmation before publishing
an AI-assisted listing.

**FR-12:** The system shall not publish a listing when required
information is missing or unconfirmed.

**FR-13:** If AI extraction fails or is unavailable, the system shall
allow the donor to enter the listing details manually.

**FR-14:** The system shall not treat an unknown allergen value as
confirmation that the food contains no allergens.

**FR-15:** The system shall preserve the donor-confirmed values as the
listing information.

### 3.3 Food Listing Management

**FR-16:** The system shall allow a donor to view the listings they have
created.

**FR-17:** The system shall allow a donor to view the current status and
remaining quantity of each listing.

**FR-18:** The system shall allow a donor to update or close a listing,
subject to applicable reservation and authorisation rules.

**FR-19:** The system shall store each listing's food description, total
quantity, available quantity, food category, location, expiry time,
allergen information, donor, creation time, and status.

**FR-20:** The system shall prevent expired or closed listings from
being presented as available for reservation.

### 3.4 Claimer Food Feed and Discovery

**FR-21:** The system shall display active, non-expired food listings to
claimers.

**FR-22:** The system shall sort listings by expiry time so that
listings expiring sooner can be prioritised.

**FR-23:** The system shall provide filters for food category and
allergen information.

**FR-24:** The system shall allow claimers to view the details of an
individual listing, including its location, expiry time, and available
quantity.

**FR-25:** The system shall refresh or revalidate listing availability
before accepting a reservation.

### 3.5 Food Reservation and Stock Management

**FR-26:** The system shall allow a claimer to request a specified
number of portions from an active listing.

**FR-27:** The system shall verify that the requested quantity is a
positive number.

**FR-28:** The system shall verify that the listing is active, has not
expired, and has sufficient available quantity.

**FR-29:** The system shall reduce the available quantity when a
reservation succeeds.

**FR-30:** The system shall create a claim record for each successful
reservation.

**FR-31:** The system shall perform stock validation and stock reduction
as one atomic operation.

**FR-32:** If two or more claimers attempt to reserve the remaining
portions at the same time, the system shall ensure that the total
quantity reserved does not exceed the available quantity.

**FR-33:** If a reservation cannot be fulfilled, the system shall reject
it and inform the claimer that the requested quantity is no longer
available.

**FR-34:** The system shall close a listing or mark it unavailable when
no portions remain.

### 3.6 Pickup Code and Collection Verification

**FR-35:** The system shall generate a unique pickup code for each
successful claim.

**FR-36:** The system shall display the pickup code to the claimer with
the claim details.

**FR-37:** The donor shall be able to submit a pickup code to verify a
collection.

**FR-38:** The system shall verify that the pickup code belongs to a
valid reservation for a listing owned by the donor performing the
verification.

**FR-39:** The system shall reject invalid, cancelled, already
collected, or otherwise ineligible pickup codes.

**FR-40:** When verification succeeds, the system shall update the claim
status to Collected.

**FR-41:** The system shall prevent the same claim from being marked as
collected more than once.

### 3.7 Dashboard and Impact

**FR-42:** The system shall provide a donor dashboard showing the
donor's listings and their statuses.

**FR-43:** The system shall provide an impact dashboard showing the
number of meals or portions successfully collected.

**FR-44:** The system shall display top donors based on a clearly
defined contribution measure.

**FR-45:** The impact count shall be based on successful collections,
not merely on created listings or uncollected reservations.

------------------------------------------------------------------------

## 4. Data Requirements

The application shall maintain records for users, food listings, and
claims.

### 4.1 User Records

Each user record shall contain:

-   Unique user identifier
-   Full name
-   Email or account identifier
-   User role
-   Account creation timestamp

### 4.2 Listing Records

Each listing record shall contain:

-   Unique listing identifier
-   Donor identifier
-   Food name or description
-   Total quantity
-   Available quantity
-   Food category (vegetarian or non-vegetarian)
-   Pickup location
-   Expiry date and time
-   Allergen information, including an indication when it is unknown
-   Listing status
-   Creation timestamp

### 4.3 Claim Records

Each claim record shall contain:

-   Unique claim identifier
-   Listing identifier
-   Claimer identifier
-   Quantity reserved
-   Unique pickup code
-   Claim status
-   Creation timestamp
-   Collection timestamp, when collected

### 4.4 Data Integrity Rules

-   Every listing shall be associated with an existing donor.
-   Every claim shall be associated with an existing listing and
    claimer.
-   Total quantity shall be greater than zero.
-   Available quantity shall be zero or greater and shall not exceed
    total quantity.
-   Claim quantity shall be greater than zero.
-   Pickup codes shall be unique.
-   A claim shall have a valid status, such as Reserved, Collected, or
    Cancelled.
-   A listing shall have a valid status, such as Active, Closed, or
    Expired.

------------------------------------------------------------------------

## 5. External Interface Requirements

### 5.1 User Interface

The application shall provide:

-   Registration and sign-in screens.
-   Role-specific donor and claimer dashboards.
-   A donor food creation screen with natural-language input and a
    manual-entry fallback.
-   An AI extraction review and confirmation screen.
-   A food listing feed with search, sorting, and filters.
-   A listing details screen.
-   A reservation interface.
-   A claim details screen showing the pickup code.
-   A donor pickup verification interface.
-   An impact dashboard.

### 5.2 AI Service Interface

The system shall send the donor's description to the configured AI
service for structured extraction.

The expected output shall contain structured fields corresponding to the
listing information described in Section 3.2.

The application shall validate the AI response before displaying it as a
draft. The AI service shall not directly publish listings or reserve
food.

### 5.3 Error and Fallback Interface

The system shall display understandable messages when:

-   AI extraction is unavailable.
-   Required listing details are missing.
-   A listing has expired.
-   Requested portions are unavailable.
-   A pickup code is invalid.
-   A user attempts an action they are not authorised to perform.

------------------------------------------------------------------------

## 6. Non-Functional Requirements

### 6.1 Performance

**NFR-01:** Common application screens should load within a reasonable
time under normal network conditions.

**NFR-02:** The system should respond to listing and reservation actions
promptly.

**NFR-03:** The system shall preserve reservation correctness even when
multiple users submit requests simultaneously.

### 6.2 Security

**NFR-04:** The system shall authenticate users before allowing
protected actions.

**NFR-05:** The system shall enforce role-based authorisation for donor
and claimer operations.

**NFR-06:** A donor shall only manage their own listings and verify
claims associated with those listings.

**NFR-07:** A claimer shall only access their own claim information and
pickup codes.

**NFR-08:** Sensitive credentials and service secrets shall not be
exposed in the public client application.

**NFR-09:** The system shall validate user input and reject invalid
data.

### 6.3 Reliability and Data Integrity

**NFR-10:** The system shall prevent over-reservation of food.

**NFR-11:** Failed reservation operations shall not leave stock counts
partially updated.

**NFR-12:** The system shall maintain consistent listing and claim
statuses.

### 6.4 Usability

**NFR-13:** The interface shall be understandable to users with basic
digital literacy.

**NFR-14:** The donor shall be able to create a listing with minimal
steps.

**NFR-15:** Errors and validation messages shall explain what the user
needs to correct.

**NFR-16:** The application shall support common desktop and mobile
screen sizes.

### 6.5 Availability and Fault Tolerance

**NFR-17:** If AI extraction fails, manual listing entry shall remain
available.

**NFR-18:** If a reservation fails, the system shall provide a clear
outcome and shall not issue a valid pickup code for an unsuccessful
claim.

------------------------------------------------------------------------

## 7. Use Cases

### UC-01: Donor Creates a Food Listing

**Primary actor:** Donor

**Preconditions:** - The donor is signed in. - The donor has surplus
food to list.

**Main flow:** 1. The donor opens the food listing creation screen. 2.
The donor enters a natural-language description. 3. The donor requests
AI extraction. 4. The system extracts the available listing details. 5.
The system displays the extracted details. 6. The donor reviews and
edits the details. 7. The donor confirms the information. 8. The system
validates and saves the listing. 9. The listing becomes visible in the
claimer feed while active and unexpired.

**Alternative flow:** - If AI extraction fails, the donor enters the
details manually and continues. - If required details are missing, the
system asks the donor to provide them before publication.

**Postcondition:** A confirmed listing is stored and available for
discovery.

### UC-02: Claimer Finds Food

**Primary actor:** Claimer

**Preconditions:** - The claimer is signed in. - Active listings are
available.

**Main flow:** 1. The claimer opens the food feed. 2. The system
displays active, unexpired listings. 3. The claimer searches, sorts, or
applies filters. 4. The claimer opens a listing. 5. The system displays
its details and available quantity.

**Postcondition:** The claimer can decide whether to reserve the
listing.

### UC-03: Claimer Reserves Food

**Primary actor:** Claimer

**Preconditions:** - The claimer is signed in. - The listing is active
and unexpired.

**Main flow:** 1. The claimer selects a listing. 2. The claimer enters
the requested quantity. 3. The system validates the quantity and current
availability. 4. The system atomically reduces available stock and
creates the claim. 5. The system generates a unique pickup code. 6. The
system displays the reservation confirmation and pickup code.

**Alternative flow:** - If the requested quantity is unavailable, the
system rejects the reservation and displays the current availability. -
If another claimer reserves the remaining portions first, the system
rejects the later request without reducing stock below zero.

**Postcondition:** A successful reservation is recorded and the
available quantity is updated.

### UC-04: Donor Verifies Collection

**Primary actor:** Donor

**Preconditions:** - The donor is signed in. - A valid reservation
exists for one of the donor's listings.

**Main flow:** 1. The donor opens the pickup verification screen. 2. The
donor enters the pickup code provided by the claimer. 3. The system
validates the code and ownership of the listing. 4. The system marks the
claim as Collected. 5. The system confirms successful verification.

**Alternative flow:** - If the code is invalid or belongs to another
donor's listing, the system rejects verification. - If the claim is
already collected or cancelled, the system rejects the attempt.

**Postcondition:** The claim is marked as collected exactly once.

### UC-05: User Views Impact

**Primary actor:** Donor or application user

**Main flow:** 1. The user opens the impact dashboard. 2. The system
calculates successful collections. 3. The system displays meals or
portions saved and top donors.

**Postcondition:** The user can view the recorded food rescue impact.

------------------------------------------------------------------------

## 8. Acceptance Criteria and Test Scenarios

The application shall be considered functionally acceptable when the
following scenarios pass.

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  AT-01                   Donor submits a clear   The system returns
                          food description for AI structured draft
                          extraction.             details for donor
                                                  review.

  AT-02                   AI service is           Manual listing entry
                          unavailable.            remains usable.

  AT-03                   Donor attempts to       The system blocks
                          publish without         publication and
                          required details.       identifies missing
                                                  information.

  AT-04                   Donor confirms a valid  The listing is saved
                          listing.                and appears in the
                                                  active claimer feed.

  AT-05                   Claimer opens the food  Only active, unexpired,
                          feed.                   available listings are
                                                  shown.

  AT-06                   Claimer filters by food The feed reflects the
                          category or allergen    selected filters.
                          information.            

  AT-07                   Claimer requests a      The reservation
                          quantity within         succeeds, stock
                          available stock.        decreases, and a pickup
                                                  code is issued.

  AT-08                   Claimer requests more   The reservation is
                          portions than are       rejected and stock
                          available.              remains unchanged.

  AT-09                   Two claimers            The system accepts only
                          simultaneously attempt  reservation requests
                          to reserve the last     that fit within the
                          available portions.     available stock; total
                                                  reserved portions never
                                                  exceed the stock.

  AT-10                   Donor verifies a valid  The associated claim
                          pickup code for their   becomes Collected.
                          listing.                

  AT-11                   Donor submits an        Verification is
                          invalid or unrelated    rejected.
                          pickup code.            

  AT-12                   A user attempts to      The system denies the
                          verify a claim          action.
                          belonging to another    
                          donor.                  

  AT-13                   A user views the impact The dashboard counts
                          dashboard.              successfully collected
                                                  portions, not merely
                                                  reservations.
  -----------------------------------------------------------------------

### 8.1 Critical Concurrency Test

This is a mandatory test because preventing over-reservation is a
central requirement.

**Initial condition:** A listing has 5 portions remaining.

**Test:** Two different claimers submit reservation requests at nearly
the same time, each requesting 5 portions.

**Expected result:** - Only one request succeeds. - The other request is
rejected because the remaining quantity is no longer sufficient. - The
available quantity becomes 0, not a negative number. - The system
creates only the successful claim. - No pickup code is issued for the
rejected request.

------------------------------------------------------------------------

## 9. Out of Scope

The following features are not part of the mandatory scope defined in
this SRS:

-   Online payment or food purchasing.
-   Food delivery or logistics management.
-   Independent laboratory or food-safety certification.
-   Automatic confirmation of allergen safety.
-   Advanced route optimisation.
-   Mandatory push notifications or SMS alerts.
-   Mandatory QR-code-based collection.
-   Complex NGO inventory management.

These may be considered as future enhancements but are not required for
the core application.

------------------------------------------------------------------------

## 10. Requirement Traceability to the Problem Statement

  -----------------------------------------------------------------------
  Problem statement requirement       Corresponding SRS section
  ----------------------------------- -----------------------------------
  Donor enters a natural-language     FR-05 to FR-06
  food message.                       

  AI extracts food details, quantity, FR-07 to FR-10
  category, location, expiry, and     
  likely allergens.                   

  Donor confirms extracted details    FR-09 to FR-15
  before posting.                     

  Active feed is sorted by expiry and FR-20 to FR-25
  supports diet/allergen filters.     

  Expired listings are hidden from    FR-20 to FR-21
  available food.                     

  Claimer reserves portions and       FR-26 to FR-36
  receives a pickup code.             

  Donor verifies the pickup code.     FR-37 to FR-41

  Dashboard shows meals saved and top FR-42 to FR-45
  donors.                             

  Stock reduction is atomic and       FR-28 to FR-34; NFR-10 to NFR-12;
  prevents simultaneous               AT-09
  over-reservation.                   
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 11. Document Approval

This SRS defines the intended requirements and acceptance criteria for
the SecondServe project. Any change to the mandatory scope should be
reviewed and reflected in an updated version of this document.

**End of Document**
