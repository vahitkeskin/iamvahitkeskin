package com.vahitkeskin.bilbakalimbenkimimapp.domain.repository

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person
import kotlinx.coroutines.flow.Flow

interface PersonRepository {
    fun observePeople(): Flow<List<Person>>
    suspend fun getPeople(): List<Person>
    suspend fun getPerson(id: String): Person?
    suspend fun save(person: Person)
    suspend fun delete(id: String)
}
