import type { BrowserContext } from "@playwright/test";
import { registerVisualSession } from "./register-visual-session";
export const detailRoutes = [
  ["member", "/people/members/member-a", "Grace Adeyemi"],
  ["visitor", "/people/visitors/record-a", "Grace Adeyemi"],
  ["family", "/people/families/family-a", "Adeyemi Family"],
  ["service", "/gatherings/attendance/services/service-a", "Sunday Community"],
  ["event", "/gatherings/events/event-a", "Community Sunday"],
  ["department", "/gatherings/groups/department-a", "Welcome Team"],
  ["cell", "/gatherings/groups/cell/group-a", "Island Home Group"],
  ["asset", "/operations/assets/asset-a", "Main Hall Projector"],
  ["sermon", "/library/sermons/sermon-a", "Grace for Today"],
  ["form", "/library/forms/form-a", "Volunteer Signup"],
  ["team", "/admin/team/staff-a", "Ada Okoro"],
  ["role", "/admin/permissions/secretary", "Secretary"],
  ["branch", "/admin/locations/branch-a", "Victoria Island Branch"],
  ["profile", "/settings/profile", "My profile"],
  ["church", "/admin/church", "The church's own details."],
] as const;
export async function detailDesignFixture(context: BrowserContext) {
  await registerVisualSession(context);
  const stamp = "2026-11-29T09:00:00Z";
  const base = {churchId:"church-a",branchId:"branch-a",branchName:"Main Branch",createdAt:stamp,updatedAt:stamp};
  const records: Record<string, unknown> = {
    "/visitors/record-a":{...base,id:"record-a",visitorId:"visitor-a",firstName:"Grace",lastName:"Adeyemi",email:"grace@example.test",phone:"+2348012345678",followUpStatus:"new",firstVisitDate:stamp,notes:"A welcome conversation",customFields:{Interests:"Community care"}},
    "/services/service-a":{...base,serviceId:"service-a",name:"Sunday Community",category:"mixed",recurrence:"weekly",dayOfWeek:0,startTime:"09:00",endTime:"11:00",isActive:true,attendanceCount:42},
    "/events/event-a/attendance":[],
    "/events/event-a":{...base,eventId:"event-a",title:"Community Sunday",type:"conference",description:"A shared day of worship and fellowship.",startDate:stamp,endDate:"2026-11-29T15:00:00Z",recurrence:"weekly",location:"Main Hall",isFree:false,price:2500,capacity:200,registrationCount:42},
    "/sermons/sermon-a":{...base,sermonId:"sermon-a",title:"Grace for Today",speaker:"Pastor Ada",seriesName:"Faith Foundations",scriptureReference:"Ephesians 2:8",sermonDate:stamp,tags:["Grace"],description:"Growing in faith together."},
    "/admin/departments/department-a":{...base,id:"department-a",name:"Welcome Team",description:"A place for everyone",headMemberId:"member-a",headFirstName:"Grace",headLastName:"Adeyemi",members:[],memberCount:12},
    "/admin/cell-groups/group-a":{...base,id:"group-a",name:"Island Home Group",leaderId:"member-a",leaderFirstName:"Grace",leaderLastName:"Adeyemi",meetingDay:"Sunday",meetingTime:"17:00"},
    "/admin/cell-groups/group-a/members":[],
    "/admin/cell-groups/group-a/attendance":[],
    "/admin/cell-groups/group-a/attendance/summary":{totalMeetings:8,averageAttendance:12},
    "/profiles/staff-a":{...base,profileId:"staff-a",userId:"staff-a",firstName:"Ada",lastName:"Okoro",email:"ada@example.test",phone:"+2348098765432",role:["secretary"],roles:[{name:"secretary",label:"Secretary"}],status:"active",isAdminHq:false,mfaEnabled:true,branch:{branchId:"branch-a",name:"Main Branch"},church:{churchId:"church-a",name:"Grace Community Church"},effectivePermissions:[{name:"members:all:read",resource:"members:all",action:"read",grantedBy:["secretary"]}]},
    "/church/roles/secretary/permissions":{roleName:"secretary",label:"Secretary",description:"Administrative team",isChurchOwned:false,isCustomized:false,permissions:[{id:"p-read",name:"members:all:read",resource:"members:all",action:"read"}]},
    "/church/roles/all":[{id:"p-read",name:"members:all:read",resource:"members:all",action:"read"},{id:"p-update",name:"members:all:update",resource:"members:all",action:"update"}],
    "/branches/branch-a":{...base,branchId:"branch-a",name:"Victoria Island Branch",address:"18 Adeola Odeku Street",city:"Lagos",state:"Lagos",country:"Nigeria",email:"office@example.test",phone:"+2348012345678",isHeadquarters:true,memberCount:412},
    "/church":{...base,churchId:"church-a",name:"Grace Community Church",denomination:"Community",email:"church@example.test",phone:"+2348012345678",city:"Lagos",state:"Lagos",country:"Nigeria"},
    "/giving/cell-groups/group-a":{data:[],total:0,categories:[],summary:{allTimeTotal:0,count:0}},
    "/church/config":{config:{timezone:"Africa/Lagos",currency:"NGN"}},
  };
  const writes: string[] = [];
  await context.route("**/api/backend/**",route=>{
    if(route.request().method()!=="GET"){writes.push(route.request().method()+" "+route.request().url());return route.abort();}
    const key=new URL(route.request().url()).pathname.replace("/api/backend","");
    return key in records?route.fulfill({json:{success:true,data:records[key]}}):route.fallback();
  });
  return {writes};
}
