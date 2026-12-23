export type PlantOpsIndustryGroup = 'life' | 'manufacturing' | 'process' | 'energy';

export interface PlantOpsIndustry {
  slug: string;
  name: string;
  group: PlantOpsIndustryGroup;
  summary: string;
  assets: readonly string[];
  priorities: readonly { title: string; description: string }[];
}

export const PLANTOPS_INDUSTRY_GROUPS = [
  { id: 'life', name: 'Life sciences & consumer', icon: 'M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7 15h10' },
  { id: 'manufacturing', name: 'Manufacturing', icon: 'M3 21V10l6 3V8l6 4V3h4l2 18H3M7 17h1M12 17h1M17 17h1' },
  { id: 'process', name: 'Process & heavy industry', icon: 'M4 21V7h6v14M14 21V3h6v18M2 21h20M4 11h6M14 7h6M7 3v4M17 11v6M4 17h6' },
  { id: 'energy', name: 'Energy & resources', icon: 'M13 2 4 14h7l-1 8 10-13h-7z' },
] as const;

/** Industry-specific summaries adapted from PlantOps360's public industry pages. */
export const PLANTOPS_INDUSTRIES: readonly PlantOpsIndustry[] = [
  {
    slug: 'api-bulk-drugs', name: 'API & Bulk Drugs', group: 'life',
    summary: 'Connect maintenance, calibration and equipment history across campaign-based API production, from reactors and centrifuges to drying and solvent systems.',
    assets: ['Process reactors', 'Centrifuges & filter dryers', 'Dryers & solvent systems'],
    priorities: [
      { title: 'Campaign readiness', description: 'Plan equipment work around production campaigns and keep findings attached to the correct asset.' },
      { title: 'Calibration history', description: 'Track instrument schedules, results and certificates alongside maintenance records.' },
      { title: 'Traceable interventions', description: 'Record repairs, readings and cleaning-related work so teams can review each intervention.' },
    ],
  },
  {
    slug: 'automotive', name: 'Automotive Components', group: 'manufacturing',
    summary: 'Organise maintenance for presses, robot cells and machining equipment, with tool history, repeat-failure records and calibration tasks in one workflow.',
    assets: ['Mechanical & hydraulic presses', 'Robot cells', 'CNC machines & lathes'],
    priorities: [
      { title: 'Capture recurring stops', description: 'Record short stoppages against machines and review the causes that return across shifts.' },
      { title: 'Plan equipment checks', description: 'Schedule machine inspections and retain the results with the equipment history.' },
      { title: 'Keep tools traceable', description: 'Bring gauges, torque tools and tooling maintenance into scheduled work and calibration records.' },
    ],
  },
  {
    slug: 'cement', name: 'Cement', group: 'process',
    summary: 'Coordinate kiln, mill and fan maintenance with shutdown plans, condition readings and critical spare parts for continuous cement operations.',
    assets: ['Rotary kilns', 'Vertical roller & ball mills', 'Process fans'],
    priorities: [
      { title: 'Prepare shutdown work', description: 'Build the job list from inspection findings and equipment history before the next planned stop.' },
      { title: 'Follow condition trends', description: 'Link vibration and temperature findings to inspection and corrective work orders.' },
      { title: 'Reserve critical spares', description: 'Connect maintenance jobs to the bearings, drives and other parts they require.' },
    ],
  },
  {
    slug: 'chemical', name: 'Chemicals', group: 'process',
    summary: 'Bring process-equipment maintenance, inspection records and work planning together for chemical plants, with equipment-specific histories and documented follow-up.',
    assets: ['Reactors & agitators', 'Process pumps', 'Heat exchangers'],
    priorities: [
      { title: 'Scheduled inspections', description: 'Keep equipment checks, dates and supporting records together instead of separate registers.' },
      { title: 'Coordinated work', description: 'Associate permits and isolation records with maintenance tasks under your site procedures.' },
      { title: 'Recurring fault history', description: 'Review repeated seal, corrosion and fouling issues against the affected equipment.' },
    ],
  },
  {
    slug: 'dairy', name: 'Dairy', group: 'life',
    summary: 'Plan maintenance around daily dairy production, linking pasteuriser, refrigeration and cleaning-system work with calibration and equipment records.',
    assets: ['Pasteurisers', 'Refrigeration compressors', 'Separators & homogenisers'],
    priorities: [
      { title: 'Refrigeration upkeep', description: 'Schedule work on chillers and compressors and keep inspection findings against each asset.' },
      { title: 'Calibration scheduling', description: 'Track instrument checks, certificates and follow-up work from a shared maintenance record.' },
      { title: 'Cleaning-system history', description: 'Maintain records for CIP equipment and the utilities used throughout production.' },
    ],
  },
  {
    slug: 'electronics', name: 'Electronics', group: 'manufacturing',
    summary: 'Track maintenance across SMT lines, cleanroom utilities and test equipment, with inspection readings, calibration dates and machine history available to technicians.',
    assets: ['SMT production lines', 'Cleanroom air handling', 'Test & measuring equipment'],
    priorities: [
      { title: 'Machine condition checks', description: 'Record nozzle, feeder and reflow checks and raise follow-up work from inspection findings.' },
      { title: 'Utility visibility', description: 'Keep cleanroom and environmental equipment checks connected to maintenance records.' },
      { title: 'Calibration control', description: 'Schedule measuring-equipment tasks and retain their results and certificates.' },
    ],
  },
  {
    slug: 'fmcg', name: 'FMCG', group: 'life',
    summary: 'Manage filling, packing and processing-line maintenance around frequent changeovers, with repeat-stop history, spare-parts planning and recorded checks.',
    assets: ['Fillers & cappers', 'Cartoners & packing machines', 'Checkweighers & detectors'],
    priorities: [
      { title: 'Record small stops', description: 'Capture short interruptions and their causes instead of losing them between shifts.' },
      { title: 'Plan around changeovers', description: 'Use equipment history to organise recurring tasks and replacement parts.' },
      { title: 'Consistent line records', description: 'Keep inspection and calibration work attached to the relevant machine across sites.' },
    ],
  },
  {
    slug: 'food-processing', name: 'Food Processing', group: 'life',
    summary: 'Connect maintenance for cooking, filling, packing and chilling equipment with cleaning-related work, calibration records and inspection follow-up.',
    assets: ['Pasteurisers & cooking equipment', 'CIP systems', 'Fillers & chilling lines'],
    priorities: [
      { title: 'Scheduled device checks', description: 'Track calibration and inspection tasks for thermometers, recorders and detection equipment.' },
      { title: 'Documented repairs', description: 'Keep repair findings, completion checks and equipment history together.' },
      { title: 'Work between runs', description: 'Plan maintenance around production windows and reserve the parts required for each job.' },
    ],
  },
  {
    slug: 'mining', name: 'Mining', group: 'energy',
    summary: 'Coordinate maintenance for mobile fleets and crushing plants, with offline field records, equipment inspections and spare-parts tracking for remote sites.',
    assets: ['Haul trucks & dumpers', 'Excavators & shovels', 'Crushers & conveyors'],
    priorities: [
      { title: 'Offline field reporting', description: 'Capture inspection findings and job updates where a continuous connection is unavailable.' },
      { title: 'Fleet service history', description: 'Keep maintenance, tyre and equipment records associated with each vehicle or machine.' },
      { title: 'Remote-site preparation', description: 'Plan work and parts availability before technicians travel to equipment.' },
    ],
  },
  {
    slug: 'oil-and-gas', name: 'Oil & Gas', group: 'energy',
    summary: 'Organise rotating-equipment maintenance, inspection documentation and turnaround work for oil, gas and petrochemical facilities.',
    assets: ['Centrifugal pumps', 'Gas compressors', 'Pressure vessels & columns'],
    priorities: [
      { title: 'Inspection documentation', description: 'Keep findings, certificates and equipment history linked to the correct asset.' },
      { title: 'Turnaround planning', description: 'Build maintenance work lists and coordinate parts and contractors around planned outages.' },
      { title: 'Traceable job records', description: 'Associate equipment checks, permits and completion records with your maintenance workflow.' },
    ],
  },
  {
    slug: 'packaging', name: 'Packaging & Printing', group: 'manufacturing',
    summary: 'Plan press, converting-line and dryer maintenance, with machine history and wear-part records that support frequent production changeovers.',
    assets: ['Printing presses', 'Dryers & exhaust systems', 'Corrugators & converting lines'],
    priorities: [
      { title: 'Wear-part planning', description: 'Track roller, knife and other replacement work before the next production run.' },
      { title: 'Recorded equipment checks', description: 'Schedule machine and dryer inspections and retain follow-up work against the equipment.' },
      { title: 'Changeover readiness', description: 'Use job history and available spares to prepare maintenance around shorter runs.' },
    ],
  },
  {
    slug: 'paper-and-pulp', name: 'Paper & Pulp', group: 'process',
    summary: 'Connect paper-machine, pulping and utility maintenance with downtime history, condition findings and parts planning for scheduled mill stops.',
    assets: ['Paper-machine drives', 'Dryer cylinders & steam systems', 'Press & calender rolls'],
    priorities: [
      { title: 'Trace recurring stoppages', description: 'Keep drive, roll and web-break findings with the relevant equipment history.' },
      { title: 'Prepare short shutdowns', description: 'Build job lists and reserve parts ahead of the next available stop.' },
      { title: 'Coordinate utility work', description: 'Bring boiler, steam and other supporting-equipment tasks into the maintenance schedule.' },
    ],
  },
  {
    slug: 'pharmaceutical', name: 'Pharmaceutical', group: 'life',
    summary: 'Bring production-equipment maintenance, calibration and utility records together so pharmaceutical teams can plan work and review equipment history.',
    assets: ['Process reactors', 'Fluid bed dryers', 'Tablet compression equipment'],
    priorities: [
      { title: 'Planned equipment work', description: 'Schedule recurring tasks and follow-up jobs against production and utility assets.' },
      { title: 'Calibration records', description: 'Keep due dates, results and certificates available alongside each instrument history.' },
      { title: 'Documented maintenance', description: 'Record technician findings and completed checklists for internal and customer review.' },
    ],
  },
  {
    slug: 'plastics', name: 'Plastics & Polymer', group: 'manufacturing',
    summary: 'Track moulding machines, extruders, dryers and tooling, with recurring maintenance schedules and an accessible history for every mould.',
    assets: ['Injection moulding machines', 'Moulds & tools', 'Extruders & material dryers'],
    priorities: [
      { title: 'Heat and hydraulic checks', description: 'Record temperature, heater and hydraulic findings against each production machine.' },
      { title: 'Mould history', description: 'Track tooling work and usage records through successive production changes.' },
      { title: 'Wear-part availability', description: 'Link maintenance tasks to heater bands, thermocouples and other required spares.' },
    ],
  },
  {
    slug: 'power-plants', name: 'Power Plants', group: 'energy',
    summary: 'Coordinate boiler, turbine and electrical-equipment work around the outage calendar, with inspection findings and maintenance records connected to each asset.',
    assets: ['Boilers & steam distribution', 'Steam turbines', 'Mills & electrical equipment'],
    priorities: [
      { title: 'Outage preparation', description: 'Collect inspection findings and maintenance jobs before the unit is taken out of service.' },
      { title: 'Recorded equipment checks', description: 'Keep operating-round findings, inspection history and follow-up jobs together.' },
      { title: 'Coordinated field work', description: 'Associate parts, permits and job records with the equipment under maintenance.' },
    ],
  },
  {
    slug: 'renewable-energy', name: 'Renewable Energy', group: 'energy',
    summary: 'Plan maintenance across solar and wind sites, with offline inspection records and equipment histories for inverters, trackers and turbines.',
    assets: ['Solar inverters', 'Solar trackers', 'Wind turbines'],
    priorities: [
      { title: 'Remote-site schedules', description: 'Organise inspection work across sites and make upcoming tasks visible to field teams.' },
      { title: 'Offline job updates', description: 'Record readings and repairs in the field and synchronise them when connectivity returns.' },
      { title: 'Equipment follow-up', description: 'Connect alarms and inspection findings to corrective work and the required spare parts.' },
    ],
  },
  {
    slug: 'steel-and-metals', name: 'Steel & Metals', group: 'process',
    summary: 'Manage furnace, crane and rolling-mill maintenance with equipment history, inspection findings and parts records for demanding production environments.',
    assets: ['Furnaces', 'EOT & ladle cranes', 'Rolling mills & gearboxes'],
    priorities: [
      { title: 'Heavy-equipment upkeep', description: 'Schedule recurring work for machinery operating under heat, dust and high loads.' },
      { title: 'Condition-led follow-up', description: 'Attach vibration and inspection findings to work orders and review repeat faults.' },
      { title: 'Accessible asset records', description: 'Keep repair details, spare-part use and examination documents with each machine.' },
    ],
  },
  {
    slug: 'sugar-and-distilleries', name: 'Sugar & Distilleries', group: 'process',
    summary: 'Prepare off-season overhauls and in-season maintenance, bringing mill, boiler and distillery equipment history into one year-round work plan.',
    assets: ['Cane mills & shredders', 'Bagasse boilers', 'Turbo-alternators'],
    priorities: [
      { title: 'Off-season overhaul', description: 'Collect work orders by department and plan the tasks needed before crushing starts.' },
      { title: 'Seasonal parts planning', description: 'Check spares and consumables against planned jobs before the maintenance window.' },
      { title: 'Carry history forward', description: 'Keep inspection findings and completed work available for the next season.' },
    ],
  },
  {
    slug: 'textile', name: 'Textile', group: 'manufacturing',
    summary: 'Coordinate recurring maintenance across spinning, weaving and processing machinery, with spare-parts records and machine histories available across shifts.',
    assets: ['Ring frames & spinning machines', 'Air-jet & rapier looms', 'Carding & blow-room machinery'],
    priorities: [
      { title: 'Repeatable machine schedules', description: 'Organise the same recurring checks across large fleets of similar equipment.' },
      { title: 'Fast job reporting', description: 'Raise equipment requests and keep the recorded fix with each machine history.' },
      { title: 'Spares and utilities', description: 'Coordinate wear-part availability with maintenance on air, humidity and other supporting systems.' },
    ],
  },
  {
    slug: 'tyre-and-rubber', name: 'Tyre & Rubber', group: 'manufacturing',
    summary: 'Connect mixer, extruder and curing-press maintenance with mould, bladder and spare-parts records across tyre and rubber production.',
    assets: ['Internal mixers', 'Mills & extruders', 'Curing presses'],
    priorities: [
      { title: 'Press maintenance history', description: 'Keep findings, repairs and recurring faults associated with each curing press.' },
      { title: 'Tooling and consumables', description: 'Track mould and bladder work alongside the equipment that uses them.' },
      { title: 'Planned replacement work', description: 'Prepare maintenance jobs with the seals, hoses and wear parts required.' },
    ],
  },
];

export const plantOpsIndustryPath = (slug = ''): string => '/plantops360/industries' + (slug ? '/' + slug : '');
