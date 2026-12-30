import type {Course} from "./course";

export function missionGroups(course: Course) {
  const groups = course.milestones ?? [{title:"Guided missions",start:0}];
  return groups.map(({title,start},index) => ({
    title, start, missions:course.missions.slice(start, groups[index+1]?.start)
  }));
}
